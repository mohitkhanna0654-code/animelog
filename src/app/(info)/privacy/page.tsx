import type { Metadata } from "next";
import Link from "next/link";
import ContactLink from "@/components/ContactLink";
import { LEGAL_UPDATED } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy policy", description: "What Animelog collects, why, who it's shared with, and how to download or delete your data.", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  return (
    <>
      <h1>Privacy policy</h1>
      <p className="mono">Last updated {LEGAL_UPDATED}</p>
      <p className="lead">Short version: we keep what&apos;s needed to run your account and show your diary. We don&apos;t sell your data, run ads or use tracking cookies.</p>

      <h2>What we collect</h2>
      <ul>
        <li><b>Account details:</b> your email address. If you sign in with Google we also receive your name and profile photo from Google.</li>
        <li><b>Your profile:</b> handle, display name, bio, photo and four favourites.</li>
        <li><b>What you post:</b> watched, liked and watchlist marks, ratings, episode progress and episode ratings, reviews, comments, likes, lists and who you follow.</li>
        <li><b>Technical data:</b> our hosting providers keep short-lived server logs (IP address, browser type, pages requested, time) to run the service and stop abuse.</li>
      </ul>
      <p>We don&apos;t collect payment details, contacts, location or anything from your camera roll. Story images are drawn on your own device and only leave it if you share them.</p>

      <h2>What&apos;s public</h2>
      <p>Animelog is a social site. Your handle, name, photo, bio, favourites, ratings, reviews, comments, lists, likes and follows can be seen by anyone, including people who aren&apos;t signed in, and may appear in search engines. Your email address is never shown.</p>

      <h2>Why we use it</h2>
      <ul>
        <li>To run your account and show your diary, profile and lists (this is the service you asked for).</li>
        <li>To work out taste match and episode heat from ratings. These are calculated inside our database and aren&apos;t shared with anyone.</li>
        <li>To keep the site secure: rate limits, preventing spam and investigating abuse (our legitimate interest).</li>
        <li>To reply when you contact us.</li>
      </ul>

      <h2>Cookies</h2>
      <p>We only use cookies that keep you signed in. They&apos;re strictly necessary, so there&apos;s no cookie banner. There are no analytics or advertising cookies. Trailers use YouTube&apos;s privacy-enhanced mode and only load after you tap play; from then on YouTube&apos;s own privacy policy applies.</p>

      <h2>Who we share it with</h2>
      <p>We don&apos;t sell or rent personal data. We use these providers to run Animelog, and they process data only on our behalf:</p>
      <ul>
        <li><b>Supabase</b>: database and sign-in.</li>
        <li><b>Vercel</b>: website hosting.</li>
        <li><b>Google</b>: only if you choose &quot;Continue with Google&quot;.</li>
        <li><b>AniList</b>: anime details and poster images. Your browser may load posters from AniList&apos;s image servers, which shows them your IP address. We never send them your account details.</li>
      </ul>
      <p>These providers may store data in other countries, including the United States, under their own safeguards. We may also disclose information if the law requires it.</p>

      <h2>How long we keep it</h2>
      <p>We keep your data while your account exists. When you delete your account, your profile and everything you posted are deleted straight away. Backups and server logs held by our providers roll off within about 30 days.</p>

      <h2>Your choices and rights</h2>
      <ul>
        <li><b>See and download:</b> <Link href="/settings">Settings</Link> → Download my data gives you a copy of everything.</li>
        <li><b>Correct:</b> edit your profile, ratings and reviews at any time.</li>
        <li><b>Delete:</b> <Link href="/settings">Settings</Link> → Delete account removes it permanently.</li>
        <li>Depending on where you live (for example the EU, UK, India or California) you may have more rights, such as to object or to complain to a data protection authority. Contact us and we&apos;ll help.</li>
      </ul>

      <h2>Children</h2>
      <p>Animelog is for people aged 13 and over (or the minimum age for online services where you live, if that is higher). If you believe a child under that age has an account, contact us and we&apos;ll delete it.</p>

      <h2>Security</h2>
      <p>Connections are encrypted (HTTPS), passwords are handled by Supabase and never stored by us in plain text, and database rules make sure only you can change your own data. No system is perfect, so please use a strong, unique password.</p>

      <h2>Changes</h2>
      <p>If we change this policy we&apos;ll update the date above, and tell you on the site if the change is significant.</p>

      <h2>Contact</h2>
      <p>Privacy questions or requests: <ContactLink subject="Privacy request" />.</p>
    </>
  );
}
