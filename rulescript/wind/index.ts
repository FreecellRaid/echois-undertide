import { canWind } from "@undertide/core";
import { requireMood, readMoods, moodState, moodEffects, moodAssignment } from "../mood-state.ts";

export default function run() {
    const input = String(cmdArgs.mood ?? "").trim();
    if (!input || String(cmdArgs.overflow ?? "").trim()) {
        throw new Error("用法：.wind 心境");
    }

    const mood = requireMood(readMoods(), input);
    if (!canWind(moodState(mood))) throw new Error("风干只适用于湿格：" + mood.alias);
    return {
        text: "风干：" + mood.alias + "恢复正常",
        effects: moodEffects([moodAssignment(mood, 0)]),
    };
}
