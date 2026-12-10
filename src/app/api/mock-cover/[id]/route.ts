import { mockFixture } from "@/lib/anilist";

/* Offline mode only (ANILIST_MOCK=1): a drawn placeholder poster. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (process.env.ANILIST_MOCK !== "1") return new Response("off", { status: 404 });
  const f = mockFixture(Number((await params).id));
  if (!f) return new Response("none", { status: 404 });
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const words = f.title.toUpperCase().split(" ");
  const lines: string[] = [];
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (last && (last + " " + w).length <= 12) lines[lines.length - 1] = last + " " + w;
    else lines.push(w);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="690" viewBox="0 0 460 690">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${f.c2}"/><stop offset="1" stop-color="${f.c1}"/></linearGradient></defs>
<rect width="460" height="690" fill="url(#g)"/><circle cx="300" cy="250" r="140" fill="${f.color}" opacity=".85"/>
${lines.slice(0, 4).map((l, i) => `<text x="34" y="${560 - (Math.min(lines.length, 4) - 1 - i) * 50}" font-family="Arial Black,Arial" font-weight="900" font-size="44" fill="#fff">${esc(l)}</text>`).join("")}
<text x="34" y="60" font-family="monospace" font-size="20" fill="#ffffffb0">${f.year} / ${f.format}</text></svg>`;
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" } });
}
