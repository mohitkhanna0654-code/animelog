/* Draws the six Instagram story styles on a 1080×1920 canvas.
   Everything is drawn by hand (no html-to-image) so it looks the same on iPhone Safari, Android and desktop. */
import { imgProxy } from "@/lib/utils";

export const W = 1080, H = 1920;

export type Pick = { id: number; title: string; cover: string | null; rating?: number | null; day?: string };

export type StoryData = {
  handle: string;
  anime?: Pick;
  episode?: number;
  episodes?: number | null;
  note?: string;
  rating?: number;
  liked?: boolean;
  rewatch?: boolean;
  quote?: string;
  top?: Pick[];
  topTitle?: string;
  picks?: Pick[];
  picksTitle?: string;
  week?: Pick[];
  weekLabel?: string;
};

export type StyleId = "now" | "finished" | "score" | "top4" | "polaroid" | "receipt";

export const STYLES: { id: StyleId; name: string; hint: string }[] = [
  { id: "now", name: "Now watching", hint: "blurred poster · episode progress" },
  { id: "finished", name: "Just finished", hint: "frosted glass card" },
  { id: "score", name: "Big score", hint: "the rating is the hero" },
  { id: "top4", name: "My top 4", hint: "numbered poster grid" },
  { id: "polaroid", name: "Polaroid picks", hint: "scrapbook recs" },
  { id: "receipt", name: "Weekly receipt", hint: "your week as a receipt" },
];

type Fonts = { d: string; s: string; m: string };
export function fonts(): Fonts {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string, fb: string) => (cs.getPropertyValue(n).trim() || fb);
  return { d: v("--f-d", "sans-serif"), s: v("--f-s", "serif"), m: v("--f-m", "serif") };
}

export async function ensureFonts(f: Fonts) {
  await Promise.all([
    document.fonts.load(`800 80px ${f.d}`), document.fonts.load(`600 40px ${f.d}`),
    document.fonts.load(`italic 400 40px ${f.s}`), document.fonts.load(`500 30px ${f.m}`),
  ]).catch(() => {});
}

const cache = new Map<string, Promise<HTMLImageElement | null>>();
export function loadImg(src: string | null | undefined): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  const url = imgProxy(src);
  if (!cache.has(url))
    cache.set(url, new Promise((res) => {
      const i = new Image();
      i.crossOrigin = "anonymous";
      i.onload = () => res(i);
      i.onerror = () => res(null);
      i.src = url;
    }));
  return cache.get(url)!;
}

/* ---------- drawing helpers ---------- */

type C = CanvasRenderingContext2D;

function cover(c: C, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const r = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / r, sh = h / r;
  c.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}

function rr(c: C, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

/** Soft blur that also works on iPhone Safari (no ctx.filter there): shrink, then scale back up in steps. */
function blurred(img: HTMLImageElement, w: number, h: number, amount = 40) {
  const steps = [Math.max(4, Math.round(w / amount)), Math.round(w / (amount / 4)), w];
  let src: CanvasImageSource = img, sw = img.naturalWidth, sh = img.naturalHeight, first = true;
  for (const tw of steps) {
    const th = Math.round((tw * h) / w);
    const cv = document.createElement("canvas");
    cv.width = tw; cv.height = th;
    const cx = cv.getContext("2d")!;
    cx.imageSmoothingEnabled = true;
    cx.imageSmoothingQuality = "high";
    if (first) {
      const r = Math.max(tw / sw, th / sh);
      const cw = tw / r, ch = th / r;
      cx.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, tw, th);
      first = false;
    } else cx.drawImage(src, 0, 0, tw, th);
    src = cv; sw = tw; sh = th;
  }
  return src as HTMLCanvasElement;
}

/** A clear accent colour taken from the poster itself (its most colourful pixels), so no story is stuck on one brand colour. */
function accent(img: HTMLImageElement | null, fallback = "#ffffff") {
  if (!img) return fallback;
  try {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 24;
    const cx = cv.getContext("2d", { willReadFrequently: true })!;
    cx.drawImage(img, 0, 0, 24, 24);
    const px = cx.getImageData(0, 0, 24, 24).data;
    let r = 0, g = 0, b = 0, wsum = 0;
    for (let i = 0; i < px.length; i += 4) {
      const mx = Math.max(px[i], px[i + 1], px[i + 2]), mn = Math.min(px[i], px[i + 1], px[i + 2]);
      const w = (mx - mn) ** 2 * (mx > 40 ? 1 : 0.1) + 1;
      r += px[i] * w; g += px[i + 1] * w; b += px[i + 2] * w; wsum += w;
    }
    r /= wsum * 255; g /= wsum * 255; b /= wsum * 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (d < 0.08) return fallback; // grey poster: keep white
    let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
    return `hsl(${Math.round(h)} 85% 70%)`;
  } catch {
    return fallback; // image without CORS: canvas would be tainted
  }
}

/** Full-bleed blurred poster with a dark wash on top. */
function backdrop(c: C, img: HTMLImageElement | null, amount: number, shade: number) {
  c.fillStyle = "#121117";
  c.fillRect(0, 0, W, H);
  if (img) c.drawImage(blurred(img, W, H, amount), -80, -80, W + 160, H + 160);
  c.fillStyle = `rgba(8,8,12,${shade})`;
  c.fillRect(0, 0, W, H);
}

function poster(c: C, img: HTMLImageElement | null, title: string, x: number, y: number, w: number, h: number, rot = 0, radius = 18, f?: Fonts) {
  c.save();
  c.translate(x + w / 2, y + h / 2);
  c.rotate((rot * Math.PI) / 180);
  c.shadowColor = "rgba(0,0,0,.45)";
  c.shadowBlur = 50;
  c.shadowOffsetY = 26;
  rr(c, -w / 2, -h / 2, w, h, radius);
  c.fillStyle = "#1e1e28";
  c.fill();
  c.shadowColor = "transparent";
  c.clip();
  if (img) cover(c, img, -w / 2, -h / 2, w, h);
  else if (f) {
    c.fillStyle = "#fff";
    c.font = `800 ${Math.round(w / 9)}px ${f.d}`;
    c.textAlign = "center";
    wrap(c, title, w - 40, 4).forEach((l, i) => c.fillText(l, 0, -h / 6 + i * (w / 8)));
  }
  c.restore();
}

function wrap(c: C, text: string, max: number, lines: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (c.measureText(t).width <= max || !cur) cur = t;
    else {
      out.push(cur);
      cur = w;
    }
  }
  if (cur) out.push(cur);
  if (out.length > lines) {
    const keep = out.slice(0, lines);
    let last = keep[lines - 1];
    while (c.measureText(last + "…").width > max && last.length) last = last.slice(0, -1);
    keep[lines - 1] = last.replace(/[\s,.;:]+$/, "") + "…";
    return keep;
  }
  return out;
}

function text(c: C, s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left", spacing = 0) {
  c.font = font;
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = "alphabetic";
  if (spacing && "letterSpacing" in c) (c as C & { letterSpacing: string }).letterSpacing = `${spacing}px`;
  c.fillText(s, x, y);
  if (spacing && "letterSpacing" in c) (c as C & { letterSpacing: string }).letterSpacing = "0px";
}

function star(c: C, cx: number, cy: number, r: number, fill: number, color: string, empty: string) {
  const path = () => {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? r * 0.45 : r;
      c.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    c.closePath();
  };
  path();
  c.fillStyle = empty;
  c.fill();
  if (fill > 0) {
    c.save();
    c.beginPath();
    c.rect(cx - r, cy - r, 2 * r * fill, 2 * r);
    c.clip();
    path();
    c.fillStyle = color;
    c.fill();
    c.restore();
  }
}

function stars(c: C, rating: number, x: number, y: number, r: number, gap: number, color: string, empty: string, align: "left" | "center" | "right" = "left") {
  const total = 5 * 2 * r + 4 * gap;
  let sx = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  for (let i = 1; i <= 5; i++) {
    const f = rating >= i * 2 ? 1 : rating === i * 2 - 1 ? 0.5 : 0;
    star(c, sx + r, y, r, f, color, empty);
    sx += 2 * r + gap;
  }
}

function footer(c: C, f: Fonts, handle: string, color: string, y = H - 110, align: CanvasTextAlign = "left", x = 90) {
  text(c, `@${handle} · ANIMELOG`, x, y, `500 30px ${f.m}`, color, align, 4);
}

function progressBars(c: C) {
  // Instagram-style story bar at the top, so the preview reads as a story.
  c.fillStyle = "rgba(255,255,255,.35)";
  rr(c, 40, 34, W - 80, 7, 4);
  c.fill();
}

/* ---------- styles ---------- */

async function drawNow(c: C, d: StoryData, f: Fonts) {
  const a = d.anime!;
  const img = await loadImg(a.cover);
  c.fillStyle = "#16131d";
  c.fillRect(0, 0, W, H);
  if (img) c.drawImage(blurred(img, W, H, 36), -60, -60, W + 120, H + 120);
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "rgba(11,11,16,.35)");
  g.addColorStop(0.45, "rgba(11,11,16,.15)");
  g.addColorStop(1, "rgba(11,11,16,.94)");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  progressBars(c);
  text(c, "ANIMELOG · NOW WATCHING", W / 2, 150, `500 32px ${f.m}`, "#ffffffdd", "center", 6);
  poster(c, img, a.title, 230, 230, 620, 930, -2, 22, f);
  c.font = `800 92px ${f.d}`;
  const lines = wrap(c, a.title, W - 180, 2);
  let y = 1330;
  lines.forEach((l) => {
    text(c, l, 90, y, `800 92px ${f.d}`, "#fff");
    y += 92;
  });
  y += 10;
  if (d.episode) {
    const of = d.episodes ? ` OF ${d.episodes}` : "";
    text(c, `EPISODE ${d.episode}${of}`, 90, y, `500 34px ${f.m}`, "#ffffffcc", "left", 5);
    if (d.episodes) {
      rr(c, 90, y + 30, W - 180, 14, 7);
      c.fillStyle = "rgba(255,255,255,.25)";
      c.fill();
      rr(c, 90, y + 30, Math.max(14, ((W - 180) * Math.min(d.episode, d.episodes)) / d.episodes), 14, 7);
      c.fillStyle = accent(img);
      c.fill();
    }
    y += 110;
  }
  if (d.note) {
    c.font = `italic 400 62px ${f.s}`;
    wrap(c, `“${d.note}”`, W - 180, 2).forEach((l) => {
      text(c, l, 90, y, `italic 400 62px ${f.s}`, "#fff");
      y += 72;
    });
  }
  footer(c, f, d.handle, "#ffffffb0");
}

async function drawFinished(c: C, d: StoryData, f: Fonts) {
  const a = d.anime!;
  const img = await loadImg(a.cover);
  backdrop(c, img, 50, 0.22);
  progressBars(c);
  // measure the card's text first so the glass hugs it
  const cx = 70, cw = W - 140, x = cx + 60, max = cw - 120;
  c.font = `800 84px ${f.d}`;
  const tl = wrap(c, a.title, max, 2);
  c.font = `italic 400 50px ${f.s}`;
  const ql = d.quote ? wrap(c, `“${d.quote}”`, max, 5) : [];
  const ch = 100 + tl.length * 88 + (d.rating ? 100 : 0) + (ql.length ? 30 + ql.length * 62 : 0) + 190;
  const cy = H - 120 - ch;
  const ph = Math.min(820, cy - 190), pw = Math.round(ph * 0.686);
  poster(c, img, a.title, (W - pw) / 2, 130 + (cy - 130 - ph) / 2 - 10, pw, ph, 0, 20, f);
  // frosted glass card: a sharper-blurred copy of the backdrop, clipped to the card
  c.save();
  c.shadowColor = "rgba(0,0,0,.35)";
  c.shadowBlur = 60;
  c.shadowOffsetY = 20;
  rr(c, cx, cy, cw, ch, 36);
  c.fillStyle = "rgba(18,16,22,.5)";
  c.fill();
  c.restore();
  c.save();
  rr(c, cx, cy, cw, ch, 36);
  c.clip();
  if (img) {
    c.globalAlpha = 0.5;
    c.drawImage(blurred(img, W, H, 90), -80, -80, W + 160, H + 160);
    c.globalAlpha = 1;
  }
  c.fillStyle = "rgba(18,16,22,.42)";
  c.fillRect(cx, cy, cw, ch);
  const sheen = c.createLinearGradient(0, cy, 0, cy + 200);
  sheen.addColorStop(0, "rgba(255,255,255,.10)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = sheen;
  c.fillRect(cx, cy, cw, 200);
  c.restore();
  rr(c, cx, cy, cw, ch, 36);
  c.strokeStyle = "rgba(255,255,255,.22)";
  c.lineWidth = 2;
  c.stroke();

  let y = cy + 100;
  const tags = ["JUST FINISHED", d.liked && "♥\uFE0E LIKED", d.rewatch && "REWATCH"].filter(Boolean).join("  ·  ");
  text(c, tags, x, y, `500 28px ${f.m}`, "rgba(255,255,255,.75)", "left", 6);
  y += 100;
  tl.forEach((l) => {
    text(c, l, x, y, `800 84px ${f.d}`, "#fff");
    y += 88;
  });
  if (d.rating) {
    stars(c, d.rating, x, y + 14, 36, 18, "#fff", "rgba(255,255,255,.25)");
    y += 100;
  }
  if (d.quote) {
    y += 30;
    ql.forEach((l) => {
      text(c, l, x, y, `italic 400 50px ${f.s}`, "#fff");
      y += 62;
    });
  }
  footer(c, f, d.handle, "rgba(255,255,255,.65)", cy + ch - 60, "left", x);
}

async function drawScore(c: C, d: StoryData, f: Fonts) {
  const a = d.anime!;
  const img = await loadImg(a.cover);
  const tint = accent(img);
  backdrop(c, img, 90, 0.72);
  progressBars(c);
  const tags = ["JUST FINISHED", d.liked && "♥\uFE0E LIKED", d.rewatch && "REWATCH"].filter(Boolean).join("  ·  ");
  c.font = `800 88px ${f.d}`;
  const tl = wrap(c, a.title, W - 180, 3);
  c.font = `italic 400 56px ${f.s}`;
  const ql = d.quote ? wrap(c, `“${d.quote}”`, W - 180, 4) : [];
  const block = 120 + tl.length * 92 + 640 + (ql.length ? 60 + ql.length * 68 : 0);
  let y = Math.max(200, (H - block) / 2 + 40);
  text(c, tags, 90, y, `500 30px ${f.m}`, "rgba(255,255,255,.7)", "left", 6);
  y += 120;
  tl.forEach((l) => {
    text(c, l, 90, y, `800 88px ${f.d}`, "#fff");
    y += 92;
  });
  const top = y - 30;
  poster(c, img, a.title, 90, top, 420, 610, 0, 18, f);
  const sx = 570;
  if (d.rating) {
    const n = (d.rating / 2).toFixed(1);
    text(c, n, sx - 10, top + 370, `800 230px ${f.d}`, "#fff", "left", -8);
    c.font = `800 230px ${f.d}`;
    const nw = c.measureText(n).width - 8 * n.length;
    text(c, "/5", sx - 10 + nw + 14, top + 360, `500 52px ${f.m}`, "rgba(255,255,255,.55)");
    stars(c, d.rating, sx, top + 450, 30, 14, tint, "rgba(255,255,255,.2)");
  } else {
    text(c, "NO RATING", sx, top + 300, `500 34px ${f.m}`, "rgba(255,255,255,.6)", "left", 5);
  }
  c.fillStyle = tint;
  c.fillRect(sx, top + 530, 90, 6);
  y = top + 610 + 110;
  if (ql.length) {
    ql.forEach((l) => {
      text(c, l, 90, y, `italic 400 56px ${f.s}`, "#fff");
      y += 68;
    });
  }
  footer(c, f, d.handle, "rgba(255,255,255,.6)");
}

async function drawTop4(c: C, d: StoryData, f: Fonts) {
  const items = (d.top || []).slice(0, 4);
  const imgs = await Promise.all(items.map((p) => loadImg(p.cover)));
  const tint = accent(imgs.find(Boolean) || null);
  c.fillStyle = "#0b0b10";
  c.fillRect(0, 0, W, H);
  progressBars(c);
  text(c, `@${d.handle.toUpperCase()} RECOMMENDS`, 90, 170, `500 32px ${f.m}`, "#9a96a6", "left", 6);
  const words = (d.topTitle || "4 anime that changed me").split(/\s+/).filter(Boolean);
  const mid = Math.ceil(words.length / 2);
  const lines = [words.slice(0, mid).join(" "), words.slice(mid).join(" ")].filter(Boolean);
  let size = 110;
  c.font = `800 ${size}px ${f.d}`;
  while (size > 56 && Math.max(...lines.map((l) => c.measureText(l).width)) > W - 180) c.font = `800 ${(size -= 4)}px ${f.d}`;
  lines.forEach((l, i) => text(c, l, 90, 290 + i * size, `800 ${size}px ${f.d}`, i ? tint : "#fff"));
  const pw = 420, ph = 630, gx = 60, x0 = (W - 2 * pw - gx) / 2, y0 = 480;
  items.forEach((p, i) => {
    const x = x0 + (i % 2) * (pw + gx), y = y0 + Math.floor(i / 2) * (ph + 110);
    poster(c, imgs[i], p.title, x, y, pw, ph, 0, 16, f);
    c.beginPath();
    c.arc(x + 6, y + 6, 40, 0, Math.PI * 2);
    c.fillStyle = "#fff";
    c.fill();
    text(c, String(i + 1), x + 6, y + 22, `800 46px ${f.d}`, "#0b0b10", "center");
    if (p.rating) stars(c, p.rating, x + 4, y + ph + 42, 17, 8, tint, "rgba(255,255,255,.15)");
    else {
      c.font = `600 30px ${f.d}`;
      text(c, wrap(c, p.title, pw, 1)[0], x, y + ph + 52, `600 30px ${f.d}`, "#c9c5d3");
    }
  });
  text(c, "SEE MY FULL LIST ON ANIMELOG →", 90, H - 110, `500 30px ${f.m}`, "#9a96a6", "left", 4);
}

async function drawPolaroid(c: C, d: StoryData, f: Fonts) {
  const items = (d.picks || []).slice(0, 3);
  const imgs = await Promise.all(items.map((p) => loadImg(p.cover)));
  c.fillStyle = "#f4efe6";
  c.fillRect(0, 0, W, H);
  progressBars(c);
  text(c, "WATCH THESE NEXT", 90, 170, `500 32px ${f.m}`, "#7a7180", "left", 6);
  text(c, d.picksTitle || "cozy picks ☁︎", 90, 290, `800 104px ${f.d}`, "#1d1a24");
  const spots = [
    { x: 70, y: 380, r: -6 },
    { x: 470, y: 760, r: 5 },
    { x: 130, y: 1150, r: -3 },
  ];
  items.forEach((p, i) => {
    const s = spots[i], w = 480, ih = 480, pad = 26, h = ih + pad + 120;
    c.save();
    c.translate(s.x + w / 2, s.y + h / 2);
    c.rotate((s.r * Math.PI) / 180);
    c.shadowColor = "rgba(0,0,0,.18)";
    c.shadowBlur = 40;
    c.shadowOffsetY = 18;
    c.fillStyle = "#fff";
    c.fillRect(-w / 2, -h / 2, w, h);
    c.shadowColor = "transparent";
    c.save();
    c.beginPath();
    c.rect(-w / 2 + pad, -h / 2 + pad, w - 2 * pad, ih - pad);
    c.clip();
    if (imgs[i]) cover(c, imgs[i]!, -w / 2 + pad, -h / 2 + pad, w - 2 * pad, ih - pad);
    else {
      c.fillStyle = "#ddd";
      c.fill();
    }
    c.restore();
    c.font = `italic 400 46px ${f.s}`;
    text(c, wrap(c, p.title, w - 60, 1)[0], 0, h / 2 - 50, `italic 400 46px ${f.s}`, "#2b2730", "center");
    c.rotate((-4 * Math.PI) / 180);
    c.fillStyle = "rgba(214,200,172,.82)";
    c.fillRect(-70, -h / 2 - 26, 140, 52);
    c.restore();
  });
  footer(c, f, d.handle, "#7a7180");
}

async function drawReceipt(c: C, d: StoryData, f: Fonts) {
  const items = (d.week || []).slice(0, 7);
  const imgs = await Promise.all(items.map((p) => loadImg(p.cover)));
  backdrop(c, imgs.find(Boolean) || null, 60, 0.45);
  progressBars(c);
  const rowH = 132;
  const ph = 520 + items.length * rowH + 420;
  const px = 90, pw = W - 180, py = Math.max(110, (H - ph) / 2);
  // paper with zigzag top and bottom
  c.save();
  c.shadowColor = "rgba(11,11,16,.2)";
  c.shadowBlur = 50;
  c.shadowOffsetY = 20;
  c.beginPath();
  const z = 22;
  c.moveTo(px, py);
  for (let x = px; x < px + pw; x += z * 2) {
    c.lineTo(x + z, py + z);
    c.lineTo(Math.min(x + 2 * z, px + pw), py);
  }
  c.lineTo(px + pw, py + ph);
  for (let x = px + pw; x > px; x -= z * 2) {
    c.lineTo(x - z, py + ph - z);
    c.lineTo(Math.max(x - 2 * z, px), py + ph);
  }
  c.closePath();
  c.fillStyle = "#fdfcf8";
  c.fill();
  c.restore();
  const cx = W / 2, ink = "#1d1a24", soft = "#6b6470";
  let y = py + 110;
  text(c, "★ ANIMELOG ★", cx, y, `500 32px ${f.m}`, ink, "center", 6);
  y += 100;
  text(c, "MY WEEK IN ANIME", cx, y, `800 78px ${f.d}`, ink, "center");
  y += 64;
  text(c, (d.weekLabel || "THIS WEEK").toUpperCase(), cx, y, `500 28px ${f.m}`, soft, "center", 4);
  const dash = (yy: number) => {
    c.save();
    c.setLineDash([14, 10]);
    c.strokeStyle = "#cfc8d4";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(px + 50, yy);
    c.lineTo(px + pw - 50, yy);
    c.stroke();
    c.restore();
  };
  y += 50;
  dash(y);
  y += 40;
  items.forEach((p, i) => {
    const tx = px + 60;
    poster(c, imgs[i], p.title, tx, y, 70, 105, 0, 6, f);
    c.font = `600 38px ${f.d}`;
    text(c, wrap(c, p.title, pw - 420, 1)[0], tx + 100, y + 48, `600 38px ${f.d}`, ink);
    text(c, (p.day || "").toUpperCase(), tx + 100, y + 92, `500 26px ${f.m}`, soft, "left", 4);
    if (p.rating) stars(c, p.rating, px + pw - 60, y + 52, 18, 6, ink, "#e2dfe6", "right");
    y += rowH;
  });
  dash(y);
  y += 70;
  const rated = items.filter((p) => p.rating);
  const avg = rated.length ? rated.reduce((s, p) => s + (p.rating || 0), 0) / rated.length / 2 : 0;
  const best = rated.slice().sort((a, b) => (b.rating || 0) - (a.rating || 0))[0];
  const line = (k: string, v: string) => {
    text(c, k, px + 60, y, `500 30px ${f.m}`, ink, "left", 4);
    c.font = `500 30px ${f.m}`;
    text(c, wrap(c, v, pw - 420, 1)[0], px + pw - 60, y, `500 30px ${f.m}`, ink, "right", 2);
    y += 58;
  };
  line("ENTRIES", String(items.length));
  if (rated.length) line("AVG RATING", `${avg.toFixed(1)} / 5`);
  if (best) line("TOP PICK", best.title.toUpperCase());
  y += 10;
  dash(y);
  y += 40;
  // barcode
  let bx = px + 120;
  let seed = d.handle.length * 7 + items.length;
  c.fillStyle = ink;
  while (bx < px + pw - 120) {
    seed = (seed * 9301 + 49297) % 233280;
    const bw = 3 + (seed % 3) * 3;
    c.fillRect(bx, y, bw, 90);
    bx += bw + 4 + (seed % 2) * 4;
  }
  y += 150;
  text(c, `@${d.handle.toUpperCase()} · THANK YOU, COME AGAIN`, cx, y, `500 26px ${f.m}`, soft, "center", 3);
}

export async function drawStory(canvas: HTMLCanvasElement, style: StyleId, d: StoryData) {
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  const f = fonts();
  await ensureFonts(f);
  c.clearRect(0, 0, W, H);
  if (style === "now") await drawNow(c, d, f);
  else if (style === "finished") await drawFinished(c, d, f);
  else if (style === "score") await drawScore(c, d, f);
  else if (style === "top4") await drawTop4(c, d, f);
  else if (style === "polaroid") await drawPolaroid(c, d, f);
  else await drawReceipt(c, d, f);
}

export function canDraw(style: StyleId, d: StoryData) {
  if (style === "now" || style === "finished" || style === "score") return !!d.anime;
  if (style === "top4") return !!d.top?.length;
  if (style === "polaroid") return !!d.picks?.length;
  return !!d.week?.length;
}
