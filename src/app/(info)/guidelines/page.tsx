import type { Metadata } from "next";
import Link from "next/link";
import ContactLink from "@/components/ContactLink";

export const metadata: Metadata = { title: "Community guidelines", description: "How to keep Animelog a good place for anime fans.", alternates: { canonical: "/guidelines" } };

export default function Guidelines() {
  return (
    <>
      <h1>Community guidelines</h1>
      <p className="lead">Disagree about anime as much as you like. Be decent to people.</p>
      <h2>Do</h2>
      <ul>
        <li>Mark reviews that give away plot as <b>contains spoilers</b>, and set the episode you got to.</li>
        <li>Review the anime, not the people who like or dislike it.</li>
        <li>Post your own words. Quote briefly and say where it&apos;s from.</li>
      </ul>
      <h2>Don&apos;t</h2>
      <ul>
        <li>Harass, threaten, bully or target anyone, or post hate based on who people are.</li>
        <li>Post sexual content involving minors, including characters who are minors. This is removed and reported.</li>
        <li>Post someone&apos;s personal information, spam, scams, or links to pirated streams or downloads.</li>
        <li>Pretend to be someone else, or use several accounts to push ratings up or down.</li>
      </ul>
      <h2>What happens</h2>
      <p>We may remove content or suspend accounts that break these rules or our <Link href="/terms">terms</Link>. To report something, contact <ContactLink subject="Report" /> with a link to it.</p>
    </>
  );
}
