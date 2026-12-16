import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * NFR-017: every text/background pair the light theme uses reaches WCAG 2.2 AA contrast. The tokens
 * are read from styles/globals.css, so a token edit that breaks a pair fails here. Add a pair to
 * PAIRS whenever the UI starts using a new combination. The brand orange (--primary, --accent) is
 * only a fill behind dark text, never a boundary or text colour on white (about 2.4:1): outlines use
 * --input, focus uses --ring, orange text uses --accent-text.
 */

type Hsl = [number, number, number];

const TEXT = 4.5;
const LARGE_OR_UI = 3;

const PAIRS: { fg: string; bg: string; min: number; use: string }[] = [
  { fg: "foreground", bg: "background", min: TEXT, use: "body text" },
  { fg: "foreground", bg: "card", min: TEXT, use: "text on cards, header" },
  { fg: "foreground", bg: "muted", min: TEXT, use: "text on hovered rows" },
  { fg: "card-foreground", bg: "card", min: TEXT, use: "card text" },
  { fg: "popover-foreground", bg: "popover", min: TEXT, use: "menus" },
  { fg: "muted-foreground", bg: "background", min: TEXT, use: "secondary text" },
  { fg: "muted-foreground", bg: "card", min: TEXT, use: "šifra, placeholders" },
  { fg: "muted-foreground", bg: "muted", min: TEXT, use: "secondary text on muted" },
  { fg: "secondary-foreground", bg: "secondary", min: TEXT, use: "trust bar" },
  { fg: "primary-foreground", bg: "primary", min: TEXT, use: "primary button" },
  { fg: "accent-foreground", bg: "accent", min: TEXT, use: "orange badges, cart count" },
  { fg: "accent-text", bg: "background", min: TEXT, use: "orange text and links" },
  { fg: "accent-text", bg: "card", min: TEXT, use: "orange text and links" },
  { fg: "accent-text", bg: "muted", min: TEXT, use: "orange text on muted" },
  { fg: "accent-text", bg: "secondary", min: LARGE_OR_UI, use: "trust-bar check icons" },
  { fg: "destructive-foreground", bg: "destructive", min: TEXT, use: "destructive button, badge" },
  { fg: "destructive", bg: "card", min: TEXT, use: "error text" },
  { fg: "concrete-200", bg: "concrete-800", min: TEXT, use: "footer text" },
  { fg: "concrete-400", bg: "concrete-800", min: TEXT, use: "footer labels" },
  { fg: "card", bg: "concrete-800", min: TEXT, use: "footer headings" },
  { fg: "input", bg: "card", min: LARGE_OR_UI, use: "form field outline" },
  { fg: "input", bg: "background", min: LARGE_OR_UI, use: "form field outline" },
  { fg: "ring", bg: "card", min: LARGE_OR_UI, use: "focus ring" },
  { fg: "ring", bg: "background", min: LARGE_OR_UI, use: "focus ring" },
];

function readLightTokens(): Map<string, Hsl> {
  const css = readFileSync(new URL("../../styles/globals.css", import.meta.url), "utf8");
  const root = /:root\s*\{([^}]*)\}/.exec(css);
  if (!root) throw new Error("No :root block in globals.css");
  const tokens = new Map<string, Hsl>();
  for (const match of root[1].matchAll(/--([\w-]+):\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%\s*;/g)) {
    tokens.set(match[1], [Number(match[2]), Number(match[3]), Number(match[4])]);
  }
  return tokens;
}

function hslToRgb([h, s, l]: Hsl): [number, number, number] {
  const sat = s / 100;
  const light = l / 100;
  const a = sat * Math.min(light, 1 - light);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [channel(0), channel(8), channel(4)];
}

function luminance(color: Hsl): number {
  const [r, g, b] = hslToRgb(color).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: Hsl, b: Hsl): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("contrast math", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio([0, 0, 0], [0, 0, 100])).toBeCloseTo(21, 5);
    expect(contrastRatio([0, 0, 100], [0, 0, 100])).toBeCloseTo(1, 5);
    // The brand orange with white text, the reason dark text is used on orange.
    expect(contrastRatio([35, 90, 50], [0, 0, 100])).toBeLessThan(3);
  });
});

describe("theme token contrast (NFR-017)", () => {
  const tokens = readLightTokens();

  it.each(PAIRS)("$fg on $bg ($use) reaches $min:1", ({ fg, bg, min }) => {
    const foreground = tokens.get(fg);
    const background = tokens.get(bg);
    expect(foreground, `token --${fg}`).toBeDefined();
    expect(background, `token --${bg}`).toBeDefined();
    expect(contrastRatio(foreground!, background!)).toBeGreaterThanOrEqual(min);
  });
});
