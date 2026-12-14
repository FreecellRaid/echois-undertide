function normalized(text) {
    return text.trim().toLowerCase();
}

function readMoods() {
    if (!character) throw new Error("请先选择一张角色卡");
    let table = getAttr(character, "心境表");
    if (typeof table === "string") {
        try {
            table = JSON.parse(table);
        } catch {
            throw new Error("角色卡的心境表格式无效");
        }
    }
    if (!Array.isArray(table) || table.length === 0) {
        throw new Error("无法读取角色卡的心境表，请检查当前角色和平台读取权限");
    }
    const aliases = new Set();
    return table.map((row) => {
        if (
            !row ||
            !["pool", "growth"].includes(row.区域) ||
            typeof row.别名 !== "string" ||
            !row.别名.trim() ||
            typeof row.原句 !== "string"
        ) {
            throw new Error("角色卡的心境表格式无效");
        }
        const alias = row.别名;
        const key = normalized(alias);
        if (aliases.has(key))
            throw new Error("角色卡存在重复心境别名：" + alias);
        aliases.add(key);
        return { alias, text: row.原句, region: row.区域 };
    });
}

function findMood(moods, input) {
    const key = normalized(input);
    const matches = moods.filter(
        (mood) =>
            normalized(mood.alias) === key || normalized(mood.text) === key,
    );
    if (matches.length > 1) throw new Error("心境名称有歧义：" + input);
    return matches[0];
}

function requireMood(moods, input) {
    const mood = findMood(moods, input);
    if (!mood) throw new Error("未找到心境：" + input);
    return mood;
}

function moodState(mood) {
    const value = getAttr(character, mood.alias);
    if (![0, 1, 2, "0", "1", "2"].includes(value) &&
        !(mood.region === "pool" && (value === 3 || value === "3"))) {
        throw new Error("无法读取心境状态：" + mood.alias);
    }
    return Number(value);
}

function moodAssignment(mood, state) {
    // The platform parses these strings as .st expressions.
    if (mood.alias.length > 198 || !/^[\p{L}\p{M}\p{N}_]+$/u.test(mood.alias)) {
        throw new Error(
            "此别名无法通过指令写入，请在角色卡手动调整：" + mood.alias,
        );
    }
    return mood.alias + "=" + state;
}

function moodEffectBatch(assignments) {
    const effects = [];
    let written = 0;
    let batch = "";
    for (const assignment of assignments) {
        if (batch && batch.length + assignment.length + 1 > 200) {
            effects.push({ type: "modifyAttr", target: "self", value: batch });
            batch = "";
            if (effects.length === 10) break;
        }
        batch = batch ? batch + "," + assignment : assignment;
        written++;
    }
    if (batch)
        effects.push({ type: "modifyAttr", target: "self", value: batch });
    return { effects, written };
}

function moodEffects(assignments) {
    const { effects, written } = moodEffectBatch(assignments);
    if (written < assignments.length)
        throw new Error("心境太多，超出单次属性更新上限");
    return effects;
}
