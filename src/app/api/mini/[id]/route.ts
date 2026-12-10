import { NextResponse } from "next/server";
import { anime } from "@/lib/anilist";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0 || id > 10_000_000) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const a = await anime(id).catch(() => null);
  if (!a) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ id: a.id, title: a.title, cover: a.cover });
}
