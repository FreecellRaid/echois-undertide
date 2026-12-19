import { dryingSteps } from "@undertide/core";
import { readMoods, moodState, moodAssignment, moodEffectBatch } from "../mood-state.ts";

export default function run() {
    const phase =
        String(cmdArgs.phase ?? "")
            .trim()
            .toLowerCase() || "all";
    if (!["wet", "sunk", "all"].includes(phase) || String(cmdArgs.overflow ?? "").trim()) {
        throw new Error("用法：.dry [wet|sunk|all]，默认 all");
    }

    const wet: string[] = [];
    const sunk: string[] = [];
    for (const mood of readMoods()) {
        if (mood.region !== "pool") continue;
        const state = moodState(mood);
        const step = dryingSteps.find((step) => step.matches(state));
        if (step && (phase === "all" || phase === step.phase)) {
            const batch = step.phase === "wet" ? wet : sunk;
            batch.push(moodAssignment(mood, step.target));
        }
    }

    const { effects, written } = moodEffectBatch([...wet, ...sunk]);
    if (!written) {
        const target = { wet: "湿格", sunk: "沉底心境", all: "心境" }[phase];
        return { text: "没有需要晾干的潮汐池" + target, effects };
    }

    const dried = Math.min(wet.length, written);
    const raised = written - dried;
    const remaining = wet.length + sunk.length - written;
    const next = dried < wet.length ? phase : "sunk";
    return {
        text:
            "晾干：" +
            dried +
            " 个湿格恢复正常，" +
            raised +
            " 个沉底心境变为湿格。" +
            (raised ? "这些心境在恢复正常前不计入渗透。" : "") +
            (remaining
                ? "还有 " + remaining + " 个心境待处理。状态更新后，输入 .dry " + next + " 继续。"
                : ""),
        effects,
    };
}
