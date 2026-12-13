/* One place for the site's public address and contact details. Set these in Vercel → Settings → Environment Variables. */
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : "https://animelog-xi.vercel.app")).replace(/\/$/, "");
export const SITE_NAME = "Animelog";
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "";
// Buy Me a Coffee (or Ko-fi) page. The "Support" links stay hidden until this is set.
export const SUPPORT_URL = process.env.NEXT_PUBLIC_SUPPORT_URL || "";
export const LEGAL_UPDATED = "12 December 2026";
export const TAGLINE = "Your anime diary. Log what you watch, rate it, review it, share it.";
