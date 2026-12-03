// Verifies WCAG 2.2 AA contrast for the prototype tokens and that tokens.css matches tokens.json. NFR-1.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.join(import.meta.dirname, "../..");
const tokens = JSON.parse(readFileSync(path.join(root, "design/tokens/tokens.json"), "utf8")) as {
  color: Record<string, string>;
};
const css = readFileSync(path.join(root, "src/styles/tokens.css"), "utf8").toLowerCase();
const c = tokens.color;

const lum = (hex: string) => {
  const v = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

// [foreground, background, minimum ratio, label]
const PAIRS: [string, string, number, string][] = [
  ["text", "background", 4.5, "body text on page"],
  ["text", "surface", 4.5, "body text on cards"],
  ["textSecondary", "background", 4.5, "secondary text on page"],
  ["textSecondary", "surface", 4.5, "secondary text on cards"],
  ["surface", "action", 4.5, "button text"],
  ["action", "surface", 4.5, "links on cards"],
  ["action", "background", 4.5, "links on page"],
  ["surface", "actionHover", 4.5, "button hover"],
  ["critical", "criticalBg", 4.5, "critical tag"],
  ["warning", "warningBg", 4.5, "warning tag"],
  ["success", "successBg", 4.5, "success tag"],
  ["info", "infoBg", 4.5, "info tag"],
  ["critical", "surface", 4.5, "critical text on white"],
  ["warning", "surface", 4.5, "warning text on white"],
  ["success", "surface", 4.5, "success text on white"],
  ["info", "surface", 4.5, "info text on white"],
  ["sidebarText", "sidebar", 4.5, "sidebar nav text"],
  ["surface", "sidebarActive", 4.5, "sidebar active item"],
  ["surface", "navy", 4.5, "navy header text"],
  ["inputBorder", "surface", 3, "form control border (non-text 3:1)"],
  ["action", "surface", 3, "focus ring"],
];

describe("design tokens", () => {
  it.each(PAIRS)("%s on %s >= %s:1 (%s)", (fg, bg, min) => {
    expect(ratio(c[fg], c[bg])).toBeGreaterThanOrEqual(min);
  });
  it("tokens.css contains every json color (hex, case-insensitive)", () => {
    for (const [name, hex] of Object.entries(c)) {
      expect(css, `${name} ${hex}`).toContain(hex.toLowerCase());
    }
  });
});
