import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";

/* Runs before every request:
   1. Rate-limits the API routes (per IP).
   2. Sets a strict Content-Security-Policy with a fresh nonce, so only our own scripts can run.
   3. Keeps the Supabase login session fresh.
   4. Sends the old vercel.app address to animelog.in. */

const isDev = process.env.NODE_ENV === "development";
const SUPA = SUPABASE_URL;
const SUPA_HOST = SUPA ? new URL(SUPA).host : "";
// A plain-http Supabase only happens when testing against a local copy.
const SUPA_LOCAL = SUPA.startsWith("http://");
const SUPA_ORIGIN = SUPA_HOST ? `${SUPA_LOCAL ? "http" : "https"}://${SUPA_HOST}` : "";

/* ---------- rate limiting ----------
   Simple fixed-window counter per IP and route group. It lives in memory, so on a
   multi-instance host (Vercel) each instance counts separately: good enough to stop
   floods from one browser; for stronger limits put Vercel Firewall rules in front. */
const LIMITS: Record<string, { max: number; windowMs: number }> = {
  img: { max: 240, windowMs: 60_000 },
  search: { max: 60, windowMs: 60_000 },
  api: { max: 120, windowMs: 60_000 },
  auth: { max: 20, windowMs: 60_000 },
};
const hits = new Map<string, { n: number; reset: number }>();

function limited(req: NextRequest): { blocked: boolean; retry: number } {
  const p = req.nextUrl.pathname;
  const group = p.startsWith("/api/img") ? "img" : p.startsWith("/api/search") ? "search" : p.startsWith("/api/") ? "api" : p.startsWith("/auth/") ? "auth" : "";
  if (!group) return { blocked: false, retry: 0 };
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  const key = `${group}:${ip}`;
  const now = Date.now();
  const { max, windowMs } = LIMITS[group];
  const cur = hits.get(key);
  if (!cur || cur.reset < now) {
    hits.set(key, { n: 1, reset: now + windowMs });
    if (hits.size > 50_000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    return { blocked: false, retry: 0 };
  }
  cur.n++;
  return { blocked: cur.n > max, retry: Math.ceil((cur.reset - now) / 1000) };
}

function csp(nonce: string) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // Inline style attributes are used for layout; styles can't run code.
    "style-src 'self' 'unsafe-inline'",
    // Official posters (AniList), trailer thumbnails (YouTube), Google/Apple profile photos.
    "img-src 'self' data: blob: https://s4.anilist.co https://img.anili.st https://i.ytimg.com https://*.googleusercontent.com",
    "font-src 'self'",
    `connect-src 'self'${SUPA_HOST ? ` ${SUPA_ORIGIN} ${SUPA_LOCAL ? "ws" : "wss"}://${SUPA_HOST}` : ""}`,
    "frame-src https://www.youtube-nocookie.com https://www.dailymotion.com",
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    `form-action 'self'${SUPA_ORIGIN ? ` ${SUPA_ORIGIN}` : ""}`,
    "frame-ancestors 'none'",
    ...(isDev || SUPA_LOCAL ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

// The old Vercel address forwards to the official one, keeping the path and query (login links included).
const OLD_HOSTS = new Set(["animelog-xi.vercel.app"]);

export async function proxy(request: NextRequest) {
  if (OLD_HOSTS.has(request.headers.get("host") || "")) {
    const to = new URL(request.nextUrl.pathname + request.nextUrl.search, "https://animelog.in");
    return NextResponse.redirect(to, 308);
  }
  const rl = limited(request);
  if (rl.blocked)
    return new NextResponse("Too many requests. Slow down a little.", {
      status: 429,
      headers: { "Retry-After": String(rl.retry), "Content-Type": "text/plain" },
    });

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = csp(nonce);
  const reqHeaders = new Headers(request.headers);
  reqHeaders.set("x-nonce", nonce);
  reqHeaders.set("Content-Security-Policy", policy);

  let response = NextResponse.next({ request: { headers: reqHeaders } });
  const url = SUPABASE_URL;
  const key = SUPABASE_KEY;
  if (url && key && !request.nextUrl.pathname.startsWith("/api/")) {
    const sb = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request: { headers: reqHeaders } });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    // getClaims checks the login token on this server (no trip to Supabase unless the token needs
    // refreshing), so page loads don't wait on the network just to keep you signed in.
    await sb.auth.getClaims();
  }
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
