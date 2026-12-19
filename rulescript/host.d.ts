// 由回声岛注入。判定回调在独立环境重跑，不能捕获外部变量。
declare const character: string;
declare const cmdArgs: Record<string, string | boolean | undefined>;
declare function getAttr(actor: string, key: string): unknown;
declare function roll(expression: string): { result: number };
declare function defineJudge<T>(
    judge: (args: { result: number; context: T }) => {
        badge: string;
        text: string;
        detail: string;
    },
    context: T,
): unknown;

type SetFieldEffect = {
    type: "setField";
    target: "self";
    path: string;
    value: string | import("@undertide/core").TableRow[];
};

type SendMessageEffect = {
    type: "sendMsg";
    value: string;
    to?: ["self"];
};
