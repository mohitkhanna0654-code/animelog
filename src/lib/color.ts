import type { CSSProperties } from "react";

// Turns an AniList poster colour (e.g. "#e4a15d") into a readable accent set for the side panel.
// Very dark or washed-out colours are lifted so buttons stay visible on the near-black page.

type HSL = [number, number, number];

function hexToHsl(hex: string): HSL | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}

function hsl([h, s, l]: HSL) {
  return `hsl(${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%)`;
}

// Relative luminance of an HSL colour, used to pick white or dark text on top of it.
function luminance([h, s, l]: HSL) {
  const S = s / 100, L = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = S * Math.min(L, 1 - L);
  const f = (n: number) => L - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(f(0)) + 0.7152 * lin(f(8)) + 0.0722 * lin(f(4));
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function panelColors(hex: string | null | undefined): CSSProperties | undefined {
  const c = hex ? hexToHsl(hex) : null;
  if (!c) return undefined; // keep the site violet
  const [h, s0, l0] = c;
  const s = s0 < 12 ? s0 : clamp(s0, 45, 90); // greys stay grey, others get some life
  const base: HSL = [h, s, clamp(l0, 48, 68)];
  const text: HSL = [h, s, Math.max(base[2], 72)]; // lighter shade for small text and stars on dark
  const deep: HSL = [h, s, base[2] - 9]; // hover sweep on the filled button
  const on = luminance(base) > 0.33 ? "#0b0b10" : "#fff";
  return { "--ac": hsl(base), "--ac2": hsl(text), "--bl": hsl(text), "--on": on, "--ac-deep": hsl(deep) } as CSSProperties;
}

// The whole anime page takes on the poster's colour: accent plus a very dark tinted background.
export function pageColors(hex: string | null | undefined): CSSProperties | undefined {
  const accent = panelColors(hex);
  const c = hex ? hexToHsl(hex) : null;
  if (!accent || !c) return undefined;
  const [h, s] = c;
  return { ...accent, "--bg": hsl([h, Math.min(s, 30), 6]), "--s1": hsl([h, Math.min(s, 22), 9]), "--s2": hsl([h, Math.min(s, 20), 13]) } as CSSProperties;
}
