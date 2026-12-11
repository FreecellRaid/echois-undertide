import { addIcon } from "./icons.js";
import {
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
} from "./model.js";
import bundledMoods from "../../data/mood_presets.json";
import bundledKeywords from "../../data/mood_keywords.json";

let moods = bundledMoods,
    keywords = bundledKeywords;
const byId = (id) => document.getElementById(id);
let state = initial(),
    activeSlot = null,
    checked = false;
const undo = {};
const embedded = window.parent !== window;
function save() {
    if (embedded)
        parent.postMessage({ type: "echoisland-save-draft", data: state }, "*");
}
function status(text) {
    byId("message").textContent = text;
}
function restore(data) {
    if (!data || typeof data !== "object") return;
    const next = initial();
    for (const key of Object.keys(profileFields))
        next[key] = String(data[key] ?? "");
    for (const zone of Object.keys(zones)) {
        next[zone] = next[zone].map((empty, i) => {
            const row = data[zone]?.[i];
            return row
                ? {
                      aspect: row.aspect === "暗" ? "暗" : "亮",
                      text: String(row.text ?? ""),
                      alias: String(row.alias ?? ""),
                  }
                : empty;
        });
        delete undo[zone];
    }
    state = next;
    checked = false;
    for (const key of Object.keys(profileFields)) byId(key).value = state[key];
    for (const zone of Object.keys(zones)) renderZone(zone);
    refresh();
}
function refresh() {
    const result = evaluate(state);
    for (const zone of Object.keys(zones)) {
        const section = byId(zone);
        section.querySelector("output").textContent =
            zone === "pool"
                ? "已填 " +
                  result.filled +
                  " / " +
                  count(zone) +
                  "　亮 " +
                  result.lights +
                  " · 暗 " +
                  (result.filled - result.lights)
                : "已用 " +
                  state[zone].filter((s) => s.text.trim() || s.alias.trim())
                      .length +
                  " / " +
                  count(zone);
        result.details[zone].forEach(({ alias, error }, i) => {
            const card = section.querySelectorAll(".slot")[i];
            const row = state[zone][i];
            card.dataset.aspect = row.aspect;
            card.querySelector("[data-field=alias]").placeholder =
                alias || "留空时取自原句";
            card.querySelector(".resolved").textContent =
                alias && row.alias.trim() !== alias ? "落卡别名：" + alias : "";
            card.querySelector(".error").textContent =
                checked || row.text.trim() ? error : "";
        });
    }
    const pool = byId("pool");
    pool.querySelector(".balance").textContent =
        result.filled === count("pool") &&
        Math.abs(2 * result.lights - result.filled) > preset.maxAspectDifference
            ? "亮暗差超过 " + preset.maxAspectDifference + "，请调整面向。"
            : "";
}
function renderZone(zone) {
    const section = byId(zone);
    section.innerHTML =
        '<h2></h2><output></output><div class="actions"><button data-action="preset">重抽全部心境</button><button data-action="keyword">重抽全部关键词</button><button data-action="undo">撤销重抽</button></div><p class="note">重抽会替换本区全部槽位。仅抽关键词会清空原句。</p><p class="balance error"></p><div class="slots"></div>';
    section.querySelector("h2").textContent = zones[zone];
    for (const button of section.querySelectorAll(".actions button")) {
        addIcon(button, button.dataset.action);
    }
    section.querySelector("[data-action=undo]").hidden = !undo[zone];
    if (zone === "growth")
        section.querySelector(".note").prepend("成长格可留空。");
    state[zone].forEach((row, i) => {
        const card = document.createElement("div");
        card.className = "slot";
        card.dataset.index = i;
        card.innerHTML =
            '<div class="slot-head"><strong></strong><select data-field="aspect"><option value="亮">亮面</option><option value="暗">暗面</option></select><button data-action="choose">选预设</button></div><label>原句<textarea rows="2" maxlength="500" data-field="text"></textarea></label><label>别名（最多 8 字）<input data-field="alias"></label><small class="resolved"></small><div class="error"></div>';
        addIcon(card.querySelector("[data-action=choose]"), "choose");
        const title = zones[zone] + " " + (i + 1);
        card.querySelector("strong").textContent = String(i + 1).padStart(
            2,
            "0",
        );
        for (const field of card.querySelectorAll("[data-field]")) {
            field.value = row[field.dataset.field];
            field.setAttribute(
                "aria-label",
                title +
                    " " +
                    { aspect: "面向", text: "原句", alias: "别名" }[
                        field.dataset.field
                    ],
            );
        }
        section.querySelector(".slots").append(card);
    });
}
function changed() {
    status("");
    refresh();
    save();
}
for (const key of Object.keys(profileFields)) {
    byId(key).maxLength = key === "name" ? 200 : 10000;
    byId(key).oninput = (e) => {
        state[key] = e.target.value;
        status("");
        save();
    };
}
function listOptions() {
    const query = norm(byId("query").value),
        aspect = byId("filter").value;
    const box = byId("options");
    box.replaceChildren();
    for (const row of moods) {
        if (
            (aspect && row.aspect !== aspect) ||
            !norm(row.text + " " + row.alias).includes(query)
        )
            continue;
        const button = document.createElement("button");
        button.textContent =
            row.aspect + " · " + row.text + "　(" + row.alias + ")";
        button.onclick = () => {
            const { zone, index } = activeSlot;
            state[zone][index] = {
                aspect: row.aspect,
                text: row.text,
                alias: shorten(row.alias),
            };
            delete undo[zone];
            byId("picker").close();
            renderZone(zone);
            changed();
        };
        box.append(button);
    }
    if (!box.childElementCount) box.textContent = "没有匹配的心境";
}
addIcon(byId("closePicker"), "close");
addIcon(byId("submit"), "submit");
byId("closePicker").onclick = () => byId("picker").close();
byId("query").oninput = listOptions;
byId("filter").onchange = listOptions;
for (const zone of Object.keys(zones)) {
    const section = byId(zone);
    section.oninput = (e) => {
        const field = e.target.dataset.field;
        if (!field) return;
        const row =
            state[zone][Number(e.target.closest(".slot").dataset.index)];
        if (field === "alias" && !e.isComposing)
            e.target.value = shorten(e.target.value);
        row[field] = e.target.value;
        delete undo[zone];
        section.querySelector("[data-action=undo]").hidden = true;
        changed();
    };
    section.onclick = (e) => {
        const action = e.target.closest("button[data-action]")?.dataset.action;
        if (!action) return;
        if (action === "choose") {
            activeSlot = {
                zone,
                index: Number(e.target.closest(".slot").dataset.index),
            };
            byId("query").value = "";
            byId("filter").value = "";
            listOptions();
            byId("picker").showModal();
            byId("query").focus();
            return;
        }
        if (action === "undo") {
            state[zone] = undo[zone];
            delete undo[zone];
        } else {
            const next = draw(zone, action === "keyword", moods, keywords);
            undo[zone] = state[zone];
            state[zone] = next;
        }
        renderZone(zone);
        changed();
    };
}
byId("submit").onclick = () => {
    checked = true;
    refresh();
    const result = evaluate(state);
    const missing = Object.entries(profileFields)
        .filter(([key]) => !state[key].trim())
        .map(([, label]) => label);
    if (missing.length) {
        status("请填写：" + missing.join("、"));
        return;
    }
    if (
        !Number.isInteger(Number(state.age)) ||
        Number(state.age) < 12 ||
        Number(state.age) > 16
    ) {
        status("年龄应为 12 到 16 岁的整数。");
        return;
    }
    if (result.errors.length) {
        status(result.errors[0]);
        return;
    }
    const card = payload(state, result);
    if (new TextEncoder().encode(JSON.stringify(card)).length > 100000) {
        status("角色数据超过平台大小限制，请缩短人物描述。");
        return;
    }
    if (embedded) {
        save();
        parent.postMessage(card, "*");
        status("角色卡已发送至回声岛。");
    } else status("本地校验通过。在回声岛角色模板中打开即可提交。");
};
window.addEventListener("message", (e) => {
    if (
        embedded &&
        e.source === parent &&
        e.data?.type === "echoisland-restore-draft"
    )
        restore(e.data.data);
});
const links = [...document.querySelectorAll("nav a")];
function highlight() {
    let current = links[0];
    for (const link of links)
        if (document.querySelector(link.hash).getBoundingClientRect().top <= 72)
            current = link;
    for (const link of links) {
        if (link === current) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
    }
}
window.addEventListener("scroll", highlight, { passive: true });
restore(state);
highlight();
async function loadShared(name, apply, valid) {
    if (!window.EI?.dataFiles?.includes(name)) return;
    try {
        const rows = await window.EI.loadData(name);
        if (
            Array.isArray(rows) &&
            rows.every(valid) &&
            ["亮", "暗"].every(
                (face) =>
                    rows.filter((r) => r.aspect === face).length >=
                    count("pool"),
            )
        )
            apply(rows);
    } catch {
        /* The packaged edition remains available offline. */
    }
}
const hasText = (value) => typeof value === "string" && Boolean(value.trim());
loadShared(
    "mood_presets.json",
    (rows) => {
        moods = rows;
    },
    (r) => r && hasText(r.text) && hasText(r.alias),
);
loadShared(
    "mood_keywords.json",
    (rows) => {
        keywords = rows;
    },
    (r) => r && hasText(r.keyword),
);
