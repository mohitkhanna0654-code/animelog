import { NextResponse } from "next/server";
import { anime } from "@/lib/anilist";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await anime(Number((await params).id)).catch(() => null);
  if (!a) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ id: a.id, title: a.title, cover: a.cover });
}
