/** Only allow redirects to paths on this site ("/u/aiko"), never to other sites. */
export function safeNext(raw: string | null | undefined, fallback = "/") {
  if (!raw || raw.length > 300) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\") || /[\u0000-\u001f]/.test(raw)) return fallback;
  try {
    const u = new URL(raw, "http://x.invalid");
    return u.host === "x.invalid" ? u.pathname + u.search + u.hash : fallback;
  } catch {
    return fallback;
  }
}
