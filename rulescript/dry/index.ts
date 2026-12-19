import { dryingSteps, type MoodState } from "@undertide/core";
import { readMoods, moodEffects, type Mood } from "../mood-state.ts";

export default function run() {
    const phase =
        String(cmdArgs.phase ?? "")
            .trim()
            .toLowerCase() || "all";
    if (!["wet", "sunk", "all"].includes(phase) || String(cmdArgs.overflow ?? "").trim())
        throw new Error("用法：.dry [wet|sunk|all]，默认 all");
    const moods = readMoods();
    const updates = new Map<Mood, MoodState>();
    let dried = 0;
    for (const mood of moods) {
        if (mood.region !== "pool") continue;
        const step = dryingSteps.find((s) => s.matches(mood.state));
        if (step && (phase === "all" || phase === step.phase)) {
            updates.set(mood, step.target);
            if (step.phase === "wet") dried++;
        }
    }
    return {
        text: updates.size
            ? `晾干：${dried} 个湿格恢复正常，${updates.size - dried} 个沉底心境变为湿格。`
            : "没有需要晾干的潮汐池心境",
        effects: moodEffects(moods, updates),
    };
}
