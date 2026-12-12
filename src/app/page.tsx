import type { Metadata } from "next";
import Link from "next/link";
import { anime, browse, currentSeason, seasonName, type Card } from "@/lib/anilist";
import Hero from "@/components/Hero";
import Poster from "@/components/Poster";
import RecentReviews from "@/components/RecentReviews";
import HomeForYou from "@/components/HomeForYou";

export const metadata: Metadata = { alternates: { canonical: "/" } };

async function safe<T>(p: Promise<T>, fallback: T): Promise<T> {
  try {
    return await p;
  } catch (e) {
    console.error(e);
    return fallback;
  }
}

function Row({ items }: { items: Card[] }) {
  return <div className="row">{items.map((a) => <Poster key={a.id} a={a} />)}</div>;
}

export default async function Home() {
  const now = currentSeason();
  const empty = { items: [] as Card[], more: false };
  const [trending, season, top, popular] = await Promise.all([
    safe(browse({ sort: "TRENDING_DESC", perPage: 18 }), empty),
    safe(browse({ season: now.season, year: now.year, sort: "POPULARITY_DESC", perPage: 18 }), empty),
    safe(browse({ sort: "SCORE_DESC", perPage: 18 }), empty),
    safe(browse({ sort: "POPULARITY_DESC", perPage: 18 }), empty),
  ]);
  const reel = trending.items.slice(0, 5);
  const details = await Promise.all(reel.map((a) => safe(anime(a.id), null)));
  const synopses: Record<number, string> = {};
  details.forEach((d) => d && (synopses[d.id] = d.description.split("\n")[0]));
  const failed = !trending.items.length && !popular.items.length;
  const pastSeasons = [
    { s: "SUMMER", y: 2023 }, { s: "FALL", y: 2023 }, { s: "WINTER", y: 2024 }, { s: "SPRING", y: 2024 },
    { s: "FALL", y: 2024 }, { s: "SPRING", y: 2025 },
  ];

  return (
    <>
      <Hero items={reel} synopses={synopses} />
      <div className="wrap">
        {failed && <p className="status"><b>Couldn&apos;t load anime right now.</b> Anime will show up again in a moment.</p>}
        <HomeForYou />
        <h2 className="sec"><span>Trending now</span><Link href="/browse?sort=TRENDING_DESC">More</Link></h2>
        <Row items={trending.items} />
        <h2 className="sec"><span>{seasonName(now.season)} {now.year}</span><Link href={`/browse?season=${now.season}&year=${now.year}`}>Whole season</Link></h2>
        <Row items={season.items} />
        <h2 className="sec"><span>Browse by season</span></h2>
        <div className="seasons">
          {pastSeasons.map(({ s, y }) => (
            <Link key={s + y} className="chip" href={`/browse?season=${s}&year=${y}`}>{seasonName(s)} {y}</Link>
          ))}
          <Link className="chip" href="/browse">Any season →</Link>
        </div>
        <h2 className="sec"><span>Highest rated</span><Link href="/browse?sort=SCORE_DESC">More</Link></h2>
        <Row items={top.items} />
        <h2 className="sec"><span>All-time popular</span><Link href="/browse">More</Link></h2>
        <Row items={popular.items} />
        <h2 className="sec"><span>Recent reviews</span><Link href="/activity?tab=everyone">Activity</Link></h2>
        <RecentReviews />
      </div>
    </>
  );
}
