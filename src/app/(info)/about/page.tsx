import type { Metadata } from "next";
import Link from "next/link";
import { SUPPORT_URL, TAGLINE } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "Animelog is a free anime diary: log what you watch, rate in half stars, write reviews, build lists, follow friends and share to your Instagram or Snapchat story.",
  alternates: { canonical: "/about" },
};

export default function About() {
  return (
    <>
      <h1>About Animelog</h1>
      <p className="lead">{TAGLINE}</p>
      <p>Animelog is a social diary for anime fans. Keep track of every show and film you watch, rate it in half stars, write a review, and see what people with your taste think.</p>
      <h2>What you can do</h2>
      <ul>
        <li><b>Log and rate</b> anything you watch, with an optional review and the episode you got to.</li>
        <li><b>Taste match</b> tells you how likely you are to enjoy an anime, from people whose ratings are close to yours.</li>
        <li><b>Episode heat</b> shows where a series gets good, from fans&apos; episode ratings.</li>
        <li><b>Spoiler shield</b> hides reviews that go past the episode you&apos;re on.</li>
        <li><b>Lists, favourites and follows</b> to share what you love.</li>
        <li><b>Story cards</b> you can post straight to your Instagram or Snapchat story.</li>
      </ul>
      <h2>Free, no ads</h2>
      <p>Animelog is free to use. We don&apos;t sell your data or show ads. Read the <Link href="/privacy">privacy policy</Link> for the details.</p>
      {SUPPORT_URL && <p>If you enjoy Animelog, you can help keep it running by <a href={SUPPORT_URL} target="_blank" rel="noopener">buying us a coffee</a>.</p>}
      <h2>Credits</h2>
      <p>Anime titles, posters and trailer links come from the public <a href="https://anilist.co" target="_blank" rel="noreferrer">AniList</a> database. Trailers play from YouTube or Dailymotion. Animelog is a fan project and is not affiliated with AniList or with any studio or publisher. All anime titles and artwork belong to their owners.</p>
      <p>Something wrong or a feature you&apos;d like? <Link href="/contact">Get in touch</Link>.</p>
    </>
  );
}
