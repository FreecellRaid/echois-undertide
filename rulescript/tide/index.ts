import { canRoll } from "@undertide/core";
import {
    readMoods,
    findMood,
    requireMood,
    moodState,
    moodAssignment,
    moodEffects,
    type Mood,
} from "../mood-state.ts";

export default function run() {
    // Validate the actual tokens rather than treating a filled positional slot as an error.
    const tokens = ["mood1", "mood2", "mood3", "overflow", "modifier", "wetOnFailure"]
        .map((name) => String(cmdArgs[name] ?? "").trim())
        .filter(Boolean);
    if (tokens.length > 5) {
        throw new Error("最多三个心境、一项骰数修正和一个额外湿格");
    }

    const moods = readMoods();
    const selected = new Set<Mood>();
    let modifier: number | undefined;
    let extraMood: Mood | undefined;

    for (const token of tokens) {
        if (/^m[+-]?\d+$/i.test(token)) {
            if (modifier !== undefined) {
                throw new Error("每次检定只能指定一项骰数修正");
            }
            modifier = Number(token.slice(1));
            if (!Number.isSafeInteger(modifier)) throw new Error("骰数修正超出整数范围");
            continue;
        }

        const mood = findMood(moods, token);
        if (!mood && /^w/i.test(token)) {
            if (extraMood || token.length === 1) {
                throw new Error("请用 w心境 指定一个大失败额外湿格");
            }
            extraMood = requireMood(moods, token.slice(1));
            continue;
        }
        if (!mood) throw new Error("未找到心境：" + token);
        if (selected.has(mood)) throw new Error("不能重复选择心境：" + mood.alias);
        selected.add(mood);
    }

    if (selected.size > 3) throw new Error("最多选用三个心境");
    const adjustment = modifier ?? 0;
    if (!selected.size && adjustment > 0) throw new Error("硬撑不能接受援助");
    const count = Math.max(1, selected.size + adjustment);
    if (!Number.isSafeInteger(count)) throw new Error("调整后的骰数超出整数范围");
    const pushing = selected.size === 0 || (adjustment < 0 && count === 1);
    if (extraMood && selected.has(extraMood)) {
        throw new Error("大失败额外湿格必须是未选用的心境");
    }

    function prepareWet(mood: Mood) {
        if (!canRoll(moodState(mood))) throw new Error("检定只能使用正常心境：" + mood.alias);
        return moodAssignment(mood, 1);
    }

    const assignments = Array.from(selected, prepareWet);
    const extraAssignment = extraMood ? prepareWet(extraMood) : undefined;
    const faces = Array.from({ length: Math.min(count, 20) }, () => Number(roll("1d6").result));
    if (faces.some((face) => ![1, 2, 3, 4, 5, 6].includes(face))) {
        throw new Error("无法取得有效的六面骰点数");
    }
    let highest = Math.max(...faces);
    const remaining = count - faces.length;
    if (remaining > 0 && highest < 6) {
        // The chance that every remaining die is at most face is (face / 6)^remaining.
        const sample = 1 - Math.random();
        while (highest < 6 && sample > (highest / 6) ** remaining) highest++;
    }
    const result = pushing ? Math.max(1, highest - 1) : highest;
    let addedWet = "";
    if (result === 1) {
        if (extraMood && extraAssignment) {
            assignments.push(extraAssignment);
            addedWet = extraMood.alias;
        } else {
            const candidates = moods.filter(
                (mood) => mood.region === "pool" && !selected.has(mood) && canRoll(moodState(mood)),
            );
            if (candidates.length > 0) {
                const index =
                    candidates.length === 1 ? 0 : Number(roll("1d" + candidates.length).result) - 1;
                const chosen = candidates[index];
                if (!chosen) throw new Error("无法随机选取大失败额外湿格");
                assignments.push(moodAssignment(chosen, 1));
                addedWet = chosen.alias;
            }
        }
    }

    const dice = count + "d6";
    return {
        dice,
        diceNum: faces.length + "d6=" + faces.join(","),
        result,
        skill: pushing ? "硬撑" : "潮汐池判定",
        skillValue: count,
        hidden: !!cmdArgs.isHidden,
        effects: moodEffects(assignments),
        judge: defineJudge(
            ({ result, context }) => {
                const badge =
                    result === 6
                        ? "大成功"
                        : result >= 4
                          ? "成功"
                          : result >= 2
                            ? "部分成功"
                            : "大失败";
                const detail = [];
                if (context.selected.length) detail.push("心境：" + context.selected.join("、"));
                if (context.adjustment > 0) detail.push("援助骰：+" + context.adjustment);
                if (context.adjustment < 0) detail.push("印记扣骰：" + context.adjustment);
                if (result === context.initialResult) {
                    detail.push(
                        (context.remaining ? "前 20 颗骰面：" : "骰面：") +
                            context.faces.join("、"),
                    );
                    if (context.remaining)
                        detail.push("其余 " + context.remaining + " 颗只计算最高点");
                    if (context.pushing) detail.push("硬撑 −1，最低为 1");
                    if (result === 1) {
                        detail.push(
                            context.addedWet
                                ? "额外湿格：" + context.addedWet
                                : "没有可用的额外湿格，请由守梦人裁定",
                        );
                    }
                }
                return {
                    badge,
                    text: "有效最高点 " + result,
                    detail: detail.join("\n").slice(0, 300),
                };
            },
            {
                selected: Array.from(selected, (mood) => mood.alias),
                adjustment,
                faces,
                remaining,
                pushing,
                addedWet,
                initialResult: result,
            },
        ),
    };
}
