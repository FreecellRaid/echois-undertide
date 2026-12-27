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
            ? `进行晾干\n${updates.size - dried} 个心境变为【*湿格】，${dried} 个心境变为【正常】`
            : "进行晾干\n没有需要晾干的潮汐池心境",
        effects: moodEffects(moods, updates),
    };
}
