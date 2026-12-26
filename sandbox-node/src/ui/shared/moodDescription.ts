import labels from "../../resources/labels.json" with { type: "json" };
import type { Mood } from "../../types/models.ts";
export function describeMood(m: Mood, separator = "　") {
    return (
        [labels.normal, labels.damp, labels.sunk, labels.exemptWet][m.state] +
        "·" +
        m.aspect +
        labels.aspectSuffix +
        separator +
        m.text
    );
}
