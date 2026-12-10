export const stars = (r?: number | null) => (r ? "★".repeat(Math.floor(r / 2)) + (r % 2 ? "½" : "") : "");

export const plural = (n: number, w: string, pl?: string) => `${n} ${n === 1 ? w : pl || w + "s"}`;

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const parseDay = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
export const fmtDay = (s: string) => {
  const d = parseDay(s);
  return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
};
export const monYear = (s: string) => {
  const d = parseDay(s);
  return `${MON[d.getMonth()]} ${d.getFullYear()}`;
};
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const ago = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d`;
  return fmtDay(iso.slice(0, 10));
};
export const fmtFormat = (f?: string | null) =>
  f ? ({ TV: "TV", MOVIE: "Film", ONA: "ONA", OVA: "OVA", SPECIAL: "Special", TV_SHORT: "TV short", MUSIC: "Music" } as Record<string, string>)[f] || f : "";

/** Same-origin copy of an AniList poster, so the story maker can draw it on a canvas. */
export const imgProxy = (u: string) => (u.startsWith("/") ? u : `/api/img?u=${encodeURIComponent(u)}`);

export const hueOf = (s: string) => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 360;
};
