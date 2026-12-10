import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/safe";
import { supabaseServer } from "@/lib/supabase/server";

/* Google / Apple / email links come back here with a one-time code; swap it for a session. */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const code = url.searchParams.get("code");
  const next = safeNext(url.searchParams.get("next"));
  const sb = await supabaseServer();
  if (code && sb) {
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(new URL("/login?error=1", url.origin));
}
