import { NextRequest } from "next/server";

/* Same-origin copy of AniList / YouTube images so the story maker can draw them on a canvas
   (browsers block reading pixels of images from other sites).
   Locked down: https only, a fixed list of hosts, no redirects, raster images only (no SVG,
   which could carry scripts), 8 MB cap, 8 s timeout. */
const ALLOWED = new Set(["s4.anilist.co", "img.anili.st", "i.ytimg.com"]);
const TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);
const MAX = 8 * 1024 * 1024;

const fail = (msg: string, status: number) =>
  new Response(msg, { status, headers: { "Content-Type": "text/plain", "X-Content-Type-Options": "nosniff" } });

export async function GET(req: NextRequest) {
  const u = req.nextUrl.searchParams.get("u");
  if (!u || u.length > 600) return fail("bad url", 400);
  let url: URL;
  try {
    url = new URL(u);
  } catch {
    return fail("bad url", 400);
  }
  if (url.protocol !== "https:" || url.port || url.username || url.password || !ALLOWED.has(url.hostname)) return fail("host not allowed", 403);

  const r = await fetch(url, { headers: { Accept: "image/*" }, redirect: "error", signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!r || !r.ok) return fail("not found", 404);
  const type = (r.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!TYPES.has(type)) return fail("not an image", 415);
  if (Number(r.headers.get("content-length") || 0) > MAX) return fail("too large", 413);
  const buf = await r.arrayBuffer();
  if (buf.byteLength > MAX) return fail("too large", 413);

  return new Response(buf, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=604800, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}
