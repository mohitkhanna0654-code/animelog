import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Newsreader, Zilla_Slab } from "next/font/google";
import localFont from "next/font/local";
import Link from "next/link";
import { connection } from "next/server";
import AuthProvider from "@/components/AuthProvider";
import Nav from "@/components/Nav";
import Onboard from "@/components/Onboard";
import ToastProvider from "@/components/Toast";
import Icon from "@/components/Icon";
import { SITE_NAME, SITE_URL, SUPPORT_URL } from "@/lib/site";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--f-d" });
const serif = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], weight: ["400"], variable: "--f-s" });
// Buttons, menu and small labels: slab serif.
// Baskervville (SIL OFL), used in the anime page's side panel.
const bask = localFont({
  src: [
    { path: "./fonts/Baskervville-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/Baskervville-Italic.ttf", weight: "400", style: "italic" },
  ],
  variable: "--f-b",
});
const mono = Zilla_Slab({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--f-m" });

const DESC = "Animelog is a free anime diary. Log the anime you watch, rate it in half stars, write reviews, build lists, follow friends and share it all to your Instagram or Snapchat story.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Animelog — your anime diary: track, rate and review anime", template: "%s · Animelog" },
  description: DESC,
  applicationName: SITE_NAME,
  keywords: ["anime tracker", "anime diary", "anime reviews", "anime ratings", "anime watchlist", "anime list", "letterboxd for anime"],
  openGraph: { type: "website", siteName: SITE_NAME, title: "Animelog — your anime diary", description: DESC, url: "/", locale: "en" },
  twitter: { card: "summary_large_image", title: "Animelog — your anime diary", description: DESC },
  // Google Search Console: set GOOGLE_SITE_VERIFICATION in Vercel to the code from the "HTML tag" method.
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#0b0b10", colorScheme: "dark" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Render per request so every page gets the CSP nonce from src/proxy.ts.
  // (AniList data is still cached for an hour in src/lib/anilist.ts.)
  await connection();
  return (
    <html lang="en" className={`${display.variable} ${serif.variable} ${mono.variable} ${bask.variable}`}>
      <body>
        <AuthProvider>
          <ToastProvider>
            <Nav />
            <Onboard />
            <main id="main">{children}</main>
            <footer className="foot">
              <div className="wrap">
                <div className="foot-brand">
                  <span className="logo sm"><span>Animelog</span></span>
                  <span className="mono">Your anime diary</span>
                  {SUPPORT_URL && <a className="btn sm coffee" href={SUPPORT_URL} target="_blank" rel="noopener"><Icon name="coffee" size={15} /> Buy me a coffee</a>}
                </div>
                <nav className="foot-links" aria-label="Footer">
                  <div><b className="mono">Explore</b><Link href="/browse">Browse</Link><Link href="/lists">Lists</Link><Link href="/activity">Activity</Link></div>
                  <div><b className="mono">Animelog</b><Link href="/about">About</Link><Link href="/guidelines">Guidelines</Link><Link href="/contact">Contact</Link></div>
                  <div><b className="mono">Legal</b><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div>
                </nav>
                <p className="foot-fine mono">© {new Date().getFullYear()} Animelog · A fan project, not affiliated with any studio. Anime titles and artwork belong to their owners.</p>
              </div>
            </footer>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
