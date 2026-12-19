import assert from "node:assert/strict";
import { checkWork, works } from "./works.mjs";

const ids = new Set();
const rules = new Set();
for (const name of Object.keys(works)) {
    const { config, dir, content } = checkWork(name);
    const id = config.sbid ?? config.id;
    assert.ok(!ids.has(id), dir + " 与其他作品重复绑定");
    ids.add(id);
    if (config.fields) rules.add(config.fields.ruleId);
    console.log(dir, Buffer.byteLength(content), "B");
}
assert.equal(rules.size, 1, "模板和指令的规则绑定不一致");
