import { canRoll } from "@undertide/core";
import { readMoods, findMood, moodEffects, type Mood } from "../mood-state.ts";

export default function run() {
    // Validate the actual tokens rather than treating a filled positional slot as an error.
    const tokens = ["mood1", "mood2", "mood3", "overflow", "modifier", "wetOnFailure"]
        .map((name) => String(cmdArgs[name] ?? "").trim())
        .filter(Boolean);
    if (tokens.length > 5) {
        throw new Error("最多三个心境、一项骰数修正和一个额外湿格");
    }

    const inputs: string[] = [];
    let quantity: number | undefined;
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

        if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(token)) {
            if (quantity !== undefined || !/^[0-3]$/.test(token))
                throw new Error("请指定一个心境数量（0 到 3）");
            quantity = Number(token);
        } else inputs.push(token);
    }

    if (
        quantity !== undefined &&
        inputs.length &&
        !(quantity === 0 && inputs.every((t) => /^w/i.test(t)))
    )
        throw new Error("数量检定不能混用心境简称或额外湿格");
    // 没有指定心境时先掷骰，硬撑大失败才需要尝试读表。
    let moods = inputs.length ? readMoods() : [];
    for (const token of inputs) {
        const mood = findMood(moods, token);
        if (!mood && /^w/i.test(token)) {
            if (extraMood || token.length === 1) {
                throw new Error("请用 w心境 指定一个大失败额外湿格");
            }
            extraMood = findMood(moods, token.slice(1));
            if (!extraMood) throw new Error("未找到额外心境");
            continue;
        }
        if (!mood) throw new Error("未找到心境：" + token);
        if (selected.has(mood)) throw new Error("不能重复选择心境：" + mood.alias);
        selected.add(mood);
    }

    if (selected.size > 3) throw new Error("最多选用三个心境");
    const base = quantity ?? selected.size;
    const manual = quantity !== undefined && quantity > 0;
    const adjustment = modifier ?? 0;
    if (!base && adjustment > 0) throw new Error("硬撑不能接受援助");
    const count = Math.max(1, base + adjustment);
    if (!Number.isSafeInteger(count)) throw new Error("调整后的骰数超出整数范围");
    const pushing = base === 0 || (adjustment < 0 && count === 1);
    if (extraMood && selected.has(extraMood)) {
        throw new Error("大失败额外湿格必须是未选用的心境");
    }

    function prepareWet(mood: Mood) {
        if (!canRoll(mood.state)) throw new Error("检定只能使用正常心境：" + mood.alias);
        return mood;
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
    if (result === 1 && !manual) {
        if (!inputs.length) {
            try {
                moods = readMoods();
            } catch {
                // 没有角色或表格不可用时，保留已经掷出的硬撑结果。
            }
        }
        if (extraMood && extraAssignment) {
            assignments.push(extraAssignment);
            addedWet = extraMood.alias;
        } else {
            const candidates = moods.filter(
                (mood) => mood.region === "pool" && !selected.has(mood) && canRoll(mood.state),
            );
            if (candidates.length > 0) {
                const index =
                    candidates.length === 1 ? 0 : Number(roll("1d" + candidates.length).result) - 1;
                const chosen = candidates[index];
                if (!chosen) throw new Error("无法随机选取大失败额外湿格");
                assignments.push(chosen);
                addedWet = chosen.alias;
            }
        }
    }

    let effects: (SetFieldEffect | SendMessageEffect)[] = [];
    try {
        effects = moodEffects(moods, new Map(assignments.map((m) => [m, 1])));
    } catch (error) {
        if (inputs.length) throw error;
        addedWet = "";
    }

    // 只有实际生成写入时才附带一条提示，物品重判不会重复发送。
    if (effects.length) {
        const changes = [];
        if (selected.size) {
            const names = Array.from(selected, (mood) => "【" + mood.alias + "】").join("");
            changes.push(names + "变为【湿格】");
        }
        if (addedWet) changes.push("额外湿格【" + addedWet + "】");
        const notice: SendMessageEffect = { type: "sendMsg", value: changes.join("，") };
        if (cmdArgs.isHidden) notice.to = ["self"];
        effects.push(notice);
    }

    const dice = count + "d6";
    return {
        dice,
        diceNum: faces.length + "d6=" + faces.join(","),
        result,
        skill: pushing ? "硬撑" : "潮汐池判定",
        skillValue: count,
        hidden: !!cmdArgs.isHidden,
        effects,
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
                if (context.manual) detail.push("使用 " + context.base + " 个心境，请手动记录湿格");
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
                                : "请手动记录一个额外湿格，无可用心境时由守梦人裁定",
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
                base,
                manual,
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
