import preset from "../../data/character_preset.json";
const profileFields = {
    name: "姓名",
    age: "年龄",
    gender: "性别",
    appearance: "外貌特征",
    background: "背景故事",
    anchor: "现实锚点",
};
const zones = { pool: "潮汐池", growth: "成长圈" };
const reserved = [
    "预设标识",
    "预设修订",
    "心境表",
    "锚点有效",
    "上次锚点重投夜次",
    ...Object.values(profileFields),
    "__proto__",
    "constructor",
    "prototype",
];
const blank = () => ({ aspect: "亮", text: "", alias: "" });
const count = (zone) => (zone === "pool" ? preset.poolSize : preset.growthSize);
const initial = () => ({
    ...Object.fromEntries(Object.keys(profileFields).map((key) => [key, ""])),
    pool: Array.from({ length: count("pool") }, blank),
    growth: Array.from({ length: count("growth") }, blank),
});
const shorten = (s, n = 8) => [...s].slice(0, n).join("");
const norm = (s) => s.trim().toLowerCase();
function uniqueAlias(base, used) {
    let alias = shorten(base);
    for (let n = 2; used.has(norm(alias)); n++) {
        const suffix = String(n);
        alias = shorten(base, 8 - suffix.length) + suffix;
    }
    return alias;
}
function evaluate(state) {
    const errors = [];
    const rows = [];
    const details = { pool: [], growth: [] };
    const seenTexts = new Set();
    const used = new Set(reserved.map(norm));
    const explicit = state.pool.map((slot) => norm(slot.alias)).filter(Boolean);
    const protectedNames = new Set([...used, ...explicit]);
    let lights = 0;
    for (const zone of Object.keys(zones)) {
        state[zone].forEach((slot, index) => {
            const text = slot.text.trim(),
                entered = slot.alias.trim();
            let alias = entered,
                error = "";
            if (zone === "pool") {
                if (!text) error = "请填写心境原句";
                else if (seenTexts.has(norm(text)))
                    error = "原句与前面的槽位重复";
                if (
                    entered &&
                    (used.has(norm(entered)) ||
                        /[.$]/.test(entered) ||
                        [...entered].length > 8)
                )
                    error = "别名重复、与角色字段冲突或格式无效";
                seenTexts.add(norm(text));
                if (text && slot.aspect === "亮") lights++;
            }
            if ((text || entered) && (!entered || zone === "growth")) {
                const base = entered
                    ? entered.replace(/[.$]/g, "")
                    : text.replace(/[\p{P}\p{S}\s]/gu, "");
                alias = uniqueAlias(base || "心境", protectedNames);
            }
            if (error)
                errors.push(zones[zone] + " " + (index + 1) + " · " + error);
            details[zone].push({ alias, error });
            if (text || entered) {
                used.add(norm(alias));
                protectedNames.add(norm(alias));
                rows.push({ region: zone, text, aspect: slot.aspect, alias });
            }
        });
    }
    const filled = state.pool.filter((slot) => slot.text.trim()).length;
    if (
        filled === count("pool") &&
        Math.abs(2 * lights - filled) > preset.maxAspectDifference
    )
        errors.push(
            "潮汐池亮暗数量差须在 " + preset.maxAspectDifference + " 以内",
        );
    return { details, rows, errors, filled, lights };
}
function shuffled(items) {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}
function draw(zone, keywordOnly, moods, keywords) {
    const size = count(zone),
        diff = preset.maxAspectDifference;
    const low = Math.ceil((size - diff) / 2),
        high = Math.floor((size + diff) / 2);
    const lights =
        zone === "pool"
            ? low + Math.floor(Math.random() * (high - low + 1))
            : Math.floor(Math.random() * (size + 1));
    const result = [],
        taken = new Set(reserved.map(norm)),
        texts = new Set();
    for (const aspect of ["亮", "暗"]) {
        let needed = aspect === "亮" ? lights : size - lights;
        for (const row of shuffled(keywordOnly ? keywords : moods)) {
            if (!needed) break;
            if (row.aspect !== aspect) continue;
            const alias = shorten(keywordOnly ? row.keyword : row.alias);
            const text = keywordOnly ? "" : row.text;
            if (taken.has(norm(alias)) || (text && texts.has(norm(text))))
                continue;
            taken.add(norm(alias));
            texts.add(norm(text));
            result.push({ aspect, alias, text });
            needed--;
        }
        if (needed) throw new Error("词库中可用的心境不足");
    }
    return shuffled(result);
}
function payload(state, result) {
    const scope = { 预设标识: preset.id, 预设修订: preset.revision };
    for (const [key, label] of Object.entries(profileFields)) {
        if (key !== "name")
            scope[label] =
                key === "age" ? Number(state.age) : state[key].trim();
    }
    scope["心境表"] = result.rows.map((row) => ({
        区域: row.region,
        原句: row.text,
        面向: row.aspect,
        别名: row.alias,
    }));
    const attributes = Object.create(null);
    for (const row of result.rows)
        attributes[row.alias] = { value: 0, min: 0, max: 2, category: "心境" };
    attributes["锚点有效"] = { value: 1, min: 0, max: 1 };
    attributes["上次锚点重投夜次"] = { value: 0, min: 0 };
    return {
        type: "echoisland-character-result",
        version: 1,
        name: state.name.trim(),
        attributes,
        scope,
        creatorState: state,
    };
}

export {
    profileFields,
    zones,
    count,
    initial,
    shorten,
    norm,
    evaluate,
    draw,
    payload,
    preset,
};
