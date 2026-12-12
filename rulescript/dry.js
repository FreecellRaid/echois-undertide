const phase = String(cmdArgs.phase ?? "").trim().toLowerCase();
if ((phase && phase !== "sunk") || String(cmdArgs.overflow ?? "").trim()) {
    throw new Error("用法：.dry，或按提示使用 .dry sunk");
}

const wet = [];
const sunk = [];
for (const mood of readMoods()) {
    if (mood.region !== "pool") continue;
    const state = moodState(mood);
    if (state === 1 && !phase) wet.push(moodAssignment(mood, 0));
    if (state === 2) sunk.push(moodAssignment(mood, 1));
}

const { effects, written } = moodEffectBatch([...wet, ...sunk]);
if (!written) {
    return { text: phase ? "没有剩余的沉底心境" : "没有需要晾干的心境", effects };
}

const dried = Math.min(wet.length, written);
const raised = written - dried;
const remaining = wet.length + sunk.length - written;
const next = dried < wet.length ? ".dry" : ".dry sunk";
return {
    text:
        "晾干：" + dried + " 个湿格恢复正常，" + raised + " 个沉底心境变为湿格。" +
        (remaining ? "还有 " + remaining + " 个心境待处理。状态更新后，输入 " + next + " 继续。" : ""),
    effects,
};
