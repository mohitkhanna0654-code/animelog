import { NextRequest, NextResponse } from "next/server";
import { browse } from "@/lib/anilist";

/* Quick title search used by the list editor and the favourites picker. */
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json([]);
  try {
    const { items } = await browse({ search: q, perPage: 10 });
    return NextResponse.json(items.map((a) => ({ id: a.id, title: a.title, cover: a.cover, year: a.year, format: a.format })));
  } catch {
    return NextResponse.json({ error: "AniList is unavailable" }, { status: 502 });
  }
}
