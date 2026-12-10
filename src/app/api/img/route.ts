import { NextRequest } from "next/server";

/* Same-origin copy of AniList / YouTube images so the story maker can draw them on a canvas
   (browsers block reading pixels of images from other sites). Only these hosts are allowed. */
const ALLOWED = ["s4.anilist.co", "img.anili.st", "img1.ak.crunchyroll.com", "i.ytimg.com"];

export async function GET(req: NextRequest) {
  const u = req.nextUrl.searchParams.get("u");
  let url: URL;
  try {
    url = new URL(u || "");
  } catch {
    return new Response("bad url", { status: 400 });
  }
  if (url.protocol !== "https:" || !ALLOWED.includes(url.hostname)) return new Response("host not allowed", { status: 403 });
  const r = await fetch(url, { headers: { Accept: "image/*" }, redirect: "error" }).catch(() => null);
  if (!r) return new Response("unavailable", { status: 502 });
  const type = r.headers.get("content-type") || "";
  if (!r.ok || !type.startsWith("image/")) return new Response("not found", { status: 404 });
  return new Response(r.body, {
    headers: { "Content-Type": type, "Cache-Control": "public, max-age=604800, immutable" },
  });
}
