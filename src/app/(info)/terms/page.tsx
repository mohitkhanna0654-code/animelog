import type { Metadata } from "next";
import Link from "next/link";
import ContactLink from "@/components/ContactLink";
import { LEGAL_UPDATED } from "@/lib/site";

export const metadata: Metadata = { title: "Terms of use", description: "The rules for using Animelog.", alternates: { canonical: "/terms" } };

export default function Terms() {
  return (
    <>
      <h1>Terms of use</h1>
      <p className="mono">Last updated {LEGAL_UPDATED}</p>
      <p className="lead">By using Animelog you agree to these terms. If you don&apos;t agree, please don&apos;t use the site.</p>

      <h2>Your account</h2>
      <ul>
        <li>You must be at least 13 (or the minimum age for online services where you live).</li>
        <li>Keep your sign-in details safe. You&apos;re responsible for what happens on your account.</li>
        <li>One person per account. Don&apos;t pretend to be someone else.</li>
      </ul>

      <h2>What you post</h2>
      <p>You own the reviews, comments and lists you write. By posting them you give Animelog a worldwide, free licence to store, display and share them on the service (for example on your profile, in feeds and in story images you create). The licence ends when you delete the content or your account, except where others have already shared it.</p>
      <p>Only post things you have the right to post, and follow the <Link href="/guidelines">community guidelines</Link>. We may remove content or suspend accounts that break these terms.</p>

      <h2>Anime information</h2>
      <p>Anime titles, posters, descriptions and trailers belong to their owners and are shown for identification and commentary. Information comes from third-party sources and may be incomplete or wrong. Animelog doesn&apos;t host or link to episodes.</p>

      <h2>Copyright complaints</h2>
      <p>If you think something on Animelog infringes your copyright, contact <ContactLink subject="Copyright notice" /> with the work, where it appears on Animelog, and how to reach you. We&apos;ll review it and remove infringing material.</p>

      <h2>Don&apos;t misuse the service</h2>
      <p>Don&apos;t try to break, overload or get around the security of Animelog, scrape it in bulk, or use it to send spam or malware.</p>

      <h2>No warranty</h2>
      <p>Animelog is a free service provided &quot;as is&quot;. We do our best to keep it running and your data safe, but we can&apos;t promise it will always be available or error-free. To the extent the law allows, we aren&apos;t liable for indirect or consequential losses, or for content posted by other users. Nothing in these terms limits rights you have under consumer law that can&apos;t be excluded.</p>

      <h2>Ending things</h2>
      <p>You can delete your account at any time in <Link href="/settings">Settings</Link>. We may suspend or close accounts that seriously or repeatedly break these terms. We may change or stop the service; if we shut it down we&apos;ll give notice so you can download your data.</p>

      <h2>Changes</h2>
      <p>We may update these terms. We&apos;ll change the date above and, for significant changes, tell you on the site. Using Animelog after that means you accept the new terms.</p>

      <h2>Contact</h2>
      <p><ContactLink subject="Terms" /></p>
    </>
  );
}
