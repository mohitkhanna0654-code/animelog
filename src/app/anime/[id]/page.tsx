import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { anime, seasonName } from "@/lib/anilist";
import { fmtFormat } from "@/lib/utils";
import { PosterImg } from "@/components/Poster";
import Poster from "@/components/Poster";
import Trailer from "@/components/Trailer";
import ActionPanel from "@/components/ActionPanel";
import CommunityRatings from "@/components/CommunityRatings";
import Synopsis from "@/components/Synopsis";
import RecentReviews from "@/components/RecentReviews";
import { pageColors } from "@/lib/color";
import EpisodeHeat from "@/components/EpisodeHeat";
import { SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ id: string }> };

// cache(): the page and its metadata share one lookup per request instead of asking AniList twice.
const load = cache(async (id: string) => {
  try {
    return await anime(Number(id));
  } catch (e) {
    console.error(e);
    return undefined;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await load((await params).id);
  if (!a) return { title: "Anime not found", robots: { index: false } };
  const title = `${a.title}${a.year ? ` (${a.year})` : ""}`;
  const description = `${a.title}: ratings, reviews, episode guide and where it gets good. ${a.description}`.replace(/\s+/g, " ").slice(0, 158).trim();
  return {
    title: `${title}: reviews and ratings`,
    description,
    alternates: { canonical: `/anime/${a.id}` },
    openGraph: { type: "video.tv_show", title, description, url: `/anime/${a.id}`, images: a.cover ? [{ url: a.cover, alt: `${a.title} poster` }] : [] },
    twitter: { card: "summary_large_image", title, description, images: a.cover ? [a.cover] : [] },
  };
}

export default async function AnimePage({ params }: Props) {
  const { id } = await params;
  const a = await load(id);
  if (a === undefined)
    return (
      <div className="wrap">
        <p className="status"><b>Couldn&apos;t load anime right now.</b> Try again in a moment.</p>
      </div>
    );
  if (!a) notFound();
  const mini = { id: a.id, title: a.title, cover: a.cover, genres: a.genres };

  // The whole page takes on the poster's colour ("each anime is its own world").
  // Structured data so search engines understand the page is about this anime.
  const ld = {
    "@context": "https://schema.org",
    "@type": a.format === "MOVIE" ? "Movie" : "TVSeries",
    name: a.title,
    alternateName: [a.romaji, a.native].filter((x) => x && x !== a.title),
    description: a.description.slice(0, 500),
    image: a.cover || undefined,
    genre: a.genres,
    ...(a.year ? { datePublished: String(a.year) } : {}),
    ...(a.episodes && a.format !== "MOVIE" ? { numberOfEpisodes: a.episodes } : {}),
    ...(a.studio ? { productionCompany: { "@type": "Organization", name: a.studio } } : {}),
    url: `${SITE_URL}/anime/${a.id}`,
  };
  return (
    <div className="world" style={pageColors(a.color)}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <div className="anime-top" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={a.banner || a.cover} alt="" className={a.banner ? "wide" : ""} />
      </div>
      <div className="wrap">
        <div className="anime-head">
          <div>
            <div className="pc"><PosterImg title={a.title} cover={a.cover} eager /><span className="vf" /></div>
            <CommunityRatings animeId={a.id} />
          </div>
          <div className="info">
            <h1>{a.title}</h1>
            {a.romaji !== a.title && <div className="alt">{a.romaji}{a.native ? ` · ${a.native}` : ""}</div>}
            <div className="facts mono">
              {a.year && <span>{a.season ? `${seasonName(a.season)} ` : ""}{a.year}</span>}
              {a.format && <span>· {fmtFormat(a.format)}</span>}
              {a.studio && <span>· by <b>{a.studio}</b></span>}
              {a.episodes ? <span>· {a.episodes} {a.episodes === 1 ? "episode" : "episodes"}</span> : null}
              {a.duration ? <span>· {a.duration} min</span> : null}
              {a.score ? <span>· Score {a.score}%</span> : null}
            </div>
            <div className="tags">
              {a.genres.map((g) => <Link key={g} href={`/browse?genre=${encodeURIComponent(g)}`}>{g}</Link>)}
            </div>
            {a.description && <Synopsis text={a.description} />}
            <EpisodeHeat animeId={a.id} episodes={a.episodes} />
            {a.trailer && (
              <div id="trailer">
                <div className="mono" style={{ marginTop: 24 }}>Trailer</div>
                <Trailer trailer={a.trailer} title={a.title} poster={a.banner || a.cover} />
              </div>
            )}
          </div>
          <div className="side">
            <ActionPanel anime={mini} episodes={a.episodes} hasTrailer={!!a.trailer} />
          </div>
        </div>

        <h2 className="sec"><span>Reviews</span></h2>
        <RecentReviews animeId={a.id} limit={20} />

        {a.recs.length > 0 && (
          <>
            <h2 className="sec"><span>If you liked this</span></h2>
            <div className="row">{a.recs.map((r) => <Poster key={r.id} a={r} />)}</div>
          </>
        )}
      </div>
    </div>
  );
}
