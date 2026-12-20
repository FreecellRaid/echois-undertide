import { canWind } from "@undertide/core";
import { findMood, readMoods, moodEffects } from "../mood-state.ts";

export default function run() {
    const input = String(cmdArgs.mood ?? "").trim();
    if (!input || String(cmdArgs.overflow ?? "").trim()) {
        throw new Error("用法：.wind 心境1");
    }

    const moods = readMoods();
    const mood = findMood(moods, input);
    if (!mood) throw new Error("未找到心境：" + input);
    if (!canWind(mood.state)) throw new Error("风干只适用于湿格：" + mood.alias);
    return {
        text: `进行风干\n【${mood.alias}】变为【正常】`,
        effects: moodEffects(moods, new Map([[mood, 0]])),
    };
}
