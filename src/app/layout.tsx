import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Newsreader, Zilla_Slab } from "next/font/google";
import localFont from "next/font/local";
import Link from "next/link";
import { connection } from "next/server";
import AuthProvider from "@/components/AuthProvider";
import Nav from "@/components/Nav";
import ToastProvider from "@/components/Toast";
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

export const metadata: Metadata = {
  title: { default: "Animelog — your anime diary", template: "%s · Animelog" },
  description: "Log the anime you watch, rate it in half stars, write reviews, build lists, follow friends and share it all to your Instagram story.",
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
            <main id="main">{children}</main>
            <footer className="foot">
              <div className="wrap">
                <span className="logo sm"><span>Animelog</span></span>
                <span className="mono">Anime data and posters from <a href="https://anilist.co" target="_blank" rel="noreferrer">AniList</a></span>
                <span className="mono"><Link href="/browse">Browse</Link> · <Link href="/lists">Lists</Link> · <Link href="/activity">Activity</Link></span>
              </div>
            </footer>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
