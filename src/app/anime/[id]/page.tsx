import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { anime, seasonName } from "@/lib/anilist";
import { fmtFormat } from "@/lib/utils";
import { PosterImg } from "@/components/Poster";
import Poster from "@/components/Poster";
import Trailer from "@/components/Trailer";
import ActionPanel from "@/components/ActionPanel";
import CommunityRatings from "@/components/CommunityRatings";
import RecentReviews from "@/components/RecentReviews";
import { pageColors } from "@/lib/color";
import EpisodeHeat from "@/components/EpisodeHeat";

type Props = { params: Promise<{ id: string }> };

async function load(id: string) {
  try {
    return await anime(Number(id));
  } catch (e) {
    console.error(e);
    return undefined;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await load((await params).id);
  if (!a) return { title: "Anime" };
  return {
    title: `${a.title}${a.year ? ` (${a.year})` : ""}`,
    description: a.description.slice(0, 160),
    openGraph: { images: a.cover ? [a.cover] : [] },
  };
}

export default async function AnimePage({ params }: Props) {
  const { id } = await params;
  const a = await load(id);
  if (a === undefined)
    return (
      <div className="wrap">
        <p className="status"><b>Couldn&apos;t reach AniList right now.</b> Try again in a moment.</p>
      </div>
    );
  if (!a) notFound();
  const mini = { id: a.id, title: a.title, cover: a.cover, genres: a.genres };

  // The whole page takes on the poster's colour ("each anime is its own world").
  return (
    <div className="world" style={pageColors(a.color)}>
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
              {a.score ? <span>· AniList {a.score}%</span> : null}
            </div>
            <div className="tags">
              {a.genres.map((g) => <Link key={g} href={`/browse?genre=${encodeURIComponent(g)}`}>{g}</Link>)}
            </div>
            {a.description && <p className="syn-full">{a.description}</p>}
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
