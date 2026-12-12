import type { Metadata } from "next";
import Link from "next/link";
import { browse, FORMATS, GENRES, SEASONS, seasonName, type BrowseArgs, type Season, type Sort } from "@/lib/anilist";
import Poster from "@/components/Poster";

export const metadata: Metadata = {
  title: "Browse anime: popular, seasonal and top rated",
  description: "Browse anime by season, year, genre and format. See what's trending, popular and top rated, then log and rate it on Animelog.",
  alternates: { canonical: "/browse" },
};

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";
const SORTS: Record<string, string> = {
  POPULARITY_DESC: "Most popular", TRENDING_DESC: "Trending", SCORE_DESC: "Highest rated", START_DATE_DESC: "Newest", TITLE_ROMAJI: "A–Z",
};

export default async function Browse({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = one(sp.q).slice(0, 80);
  const season = SEASONS.includes(one(sp.season) as Season) ? (one(sp.season) as Season) : undefined;
  const yearN = Number(one(sp.year));
  const year = yearN >= 1940 && yearN <= 2100 ? yearN : undefined;
  const genre = GENRES.includes(one(sp.genre)) ? one(sp.genre) : undefined;
  const format = FORMATS[one(sp.format)] ? one(sp.format) : undefined;
  const sort = (SORTS[one(sp.sort)] ? one(sp.sort) : undefined) as Sort | undefined;
  const page = Math.max(1, Math.min(50, Number(one(sp.page)) || 1));
  const args: BrowseArgs = { search: q || undefined, season: year ? season : undefined, year, genre, format, sort, page, perPage: 30 };

  let res: Awaited<ReturnType<typeof browse>> | null = null;
  try {
    res = await browse(args);
  } catch (e) {
    console.error(e);
  }

  const heading = q ? `Results for “${q}”` : season && year ? `${seasonName(season)} ${year} anime` : year ? `${year} anime` : genre ? `${genre} anime` : "Browse anime";
  const link = (p: number) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (season) u.set("season", season);
    if (year) u.set("year", String(year));
    if (genre) u.set("genre", genre);
    if (format) u.set("format", format);
    if (sort) u.set("sort", sort);
    u.set("page", String(p));
    return `/browse?${u}`;
  };
  const thisYear = new Date().getFullYear();

  return (
    <div className="wrap">
      <h1 style={{ marginTop: 40, textTransform: "uppercase" }}>{heading}</h1>
      <form className="filters" action="/browse">
        <div>
          <label htmlFor="q">Title</label>
          <input id="q" name="q" defaultValue={q} placeholder="Frieren, Bebop, Your Name…" />
        </div>
        <div>
          <label htmlFor="season">Season</label>
          <select id="season" name="season" defaultValue={season || ""}>
            <option value="">Any</option>
            {SEASONS.map((s) => <option key={s} value={s}>{seasonName(s)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="year">Year</label>
          <select id="year" name="year" defaultValue={year ? String(year) : ""}>
            <option value="">Any</option>
            {Array.from({ length: thisYear + 2 - 1960 }, (_, i) => thisYear + 1 - i).map((y) => <option key={y}>{y}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="genre">Genre</label>
          <select id="genre" name="genre" defaultValue={genre || ""}>
            <option value="">Any</option>
            {GENRES.map((g) => <option key={g}>{g}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="format">Format</label>
          <select id="format" name="format" defaultValue={format || ""}>
            <option value="">Any</option>
            {Object.entries(FORMATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="sort">Sort</label>
          <select id="sort" name="sort" defaultValue={sort || ""}>
            <option value="">{q ? "Best match" : "Most popular"}</option>
            {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <button className="btn go" style={{ gridColumn: "1 / -1", justifySelf: "start" }}>Show anime</button>
      </form>
      {season && !year && <p className="mono">Pick a year too to see a whole season.</p>}

      {!res ? (
        <p className="status"><b>Couldn&apos;t load anime right now.</b> Try again in a moment.</p>
      ) : res.items.length ? (
        <>
          <div className="grid" style={{ marginTop: 24 }}>{res.items.map((a, i) => <Poster key={a.id} a={a} eager={i < 6} />)}</div>
          <div className="pager">
            {page > 1 && <Link className="btn" href={link(page - 1)}>← Previous</Link>}
            {res.more && <Link className="btn" href={link(page + 1)}>Next →</Link>}
          </div>
        </>
      ) : (
        <p className="empty" style={{ marginTop: 24 }}>No anime matched. Try fewer filters.</p>
      )}
    </div>
  );
}
