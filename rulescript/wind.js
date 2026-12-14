const input = String(cmdArgs.mood ?? "").trim();
if (!input || String(cmdArgs.overflow ?? "").trim()) {
    throw new Error("用法：.wind 心境");
}

const mood = requireMood(readMoods(), input);
if (![1, 3].includes(moodState(mood))) throw new Error("风干只适用于湿格或上浮心境：" + mood.alias);
return {
    text: "风干：" + mood.alias + "恢复正常",
    effects: moodEffects([moodAssignment(mood, 0)]),
};
