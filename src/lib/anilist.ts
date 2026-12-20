import "server-only";
import { unstable_cache } from "next/cache";
import fixtures from "./fixtures.json";

/* Everything about an anime (title, official poster, banner, trailer, studio,
   episodes) comes from AniList's free public GraphQL API: no key needed.
   Responses are cached on the server for an hour so the site stays fast and
   well inside AniList's rate limit. Posters load in the visitor's browser
   straight from AniList's image CDN. */

const ENDPOINT = "https://graphql.anilist.co";
const MOCK = process.env.ANILIST_MOCK === "1";

export type Card = {
  id: number;
  title: string;
  cover: string;
  color: string | null;
  format: string | null;
  year: number | null;
  episodes: number | null;
  score: number | null;
  genres: string[];
};

export type Detail = Card & {
  romaji: string;
  native: string | null;
  banner: string | null;
  description: string;
  studio: string | null;
  season: string | null;
  status: string | null;
  duration: number | null;
  trailer: { id: string; site: "youtube" | "dailymotion" } | null;
  recs: Card[];
};

export type Season = "WINTER" | "SPRING" | "SUMMER" | "FALL";
export type Sort = "TRENDING_DESC" | "POPULARITY_DESC" | "SCORE_DESC" | "START_DATE_DESC" | "TITLE_ROMAJI";

export type BrowseArgs = {
  search?: string;
  season?: Season;
  year?: number;
  genre?: string;
  format?: string;
  sort?: Sort;
  page?: number;
  perPage?: number;
};

export const GENRES = [
  "Action", "Adventure", "Comedy", "Drama", "Ecchi", "Fantasy", "Horror", "Mahou Shoujo", "Mecha", "Music",
  "Mystery", "Psychological", "Romance", "Sci-Fi", "Slice of Life", "Sports", "Supernatural", "Thriller",
];

export const FORMATS: Record<string, string> = { TV: "TV", MOVIE: "Movie", ONA: "ONA", OVA: "OVA", SPECIAL: "Special", TV_SHORT: "TV short" };

const CARD = `id title{romaji english} coverImage{extraLarge large color} format seasonYear episodes averageScore genres`;

type RawCard = {
  id: number;
  title: { romaji: string; english: string | null; native?: string | null };
  coverImage: { extraLarge: string | null; large: string | null; color: string | null };
  format: string | null;
  seasonYear: number | null;
  episodes: number | null;
  averageScore: number | null;
  genres: string[];
};

const toCard = (m: RawCard): Card => ({
  id: m.id,
  title: m.title.english || m.title.romaji,
  cover: m.coverImage.extraLarge || m.coverImage.large || "",
  color: m.coverImage.color,
  format: m.format,
  year: m.seasonYear,
  episodes: m.episodes,
  score: m.averageScore,
  genres: m.genres || [],
});

// Each try gives up after 8 s, so a slow AniList never leaves a page hanging.
// One retry for rate limits (429), server errors and network blips, waiting at most 3 s.
async function gql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  let res: Response | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ query, variables }),
        cache: "no-store", // unstable_cache below does the caching
        signal: AbortSignal.timeout(8000),
      });
    } catch (e) {
      if (attempt) throw e;
      await new Promise((r) => setTimeout(r, 600));
      continue;
    }
    if (res.ok || attempt || (res.status !== 429 && res.status < 500)) break;
    const wait = Math.min(3, Number(res.headers.get("retry-after")) || 1);
    await new Promise((r) => setTimeout(r, wait * 1000));
  }
  if (!res || !res.ok) throw new Error(`AniList ${res?.status ?? "unreachable"}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors[0].message);
  return json.data as T;
}

/* ---------------- browse / search / seasons ---------------- */

const browseRaw = unstable_cache(
  async (a: BrowseArgs) => {
    const vars: Record<string, unknown> = {
      page: a.page || 1,
      perPage: a.perPage || 30,
      sort: [a.sort || (a.search ? "SEARCH_MATCH" : "POPULARITY_DESC")],
    };
    if (a.search) vars.search = a.search;
    if (a.season) vars.season = a.season;
    if (a.year) vars.seasonYear = a.year;
    if (a.genre) vars.genre = a.genre;
    if (a.format) vars.format = a.format;
    const q = `query($page:Int,$perPage:Int,$search:String,$season:MediaSeason,$seasonYear:Int,$genre:String,$format:MediaFormat,$sort:[MediaSort]){
      Page(page:$page,perPage:$perPage){ pageInfo{hasNextPage}
        media(type:ANIME,isAdult:false,search:$search,season:$season,seasonYear:$seasonYear,genre:$genre,format:$format,sort:$sort){ ${CARD} } } }`;
    const d = await gql<{ Page: { pageInfo: { hasNextPage: boolean }; media: RawCard[] } }>(q, vars);
    return { items: d.Page.media.map(toCard), more: d.Page.pageInfo.hasNextPage };
  },
  ["anilist-browse"],
  { revalidate: 3600 },
);

export async function browse(a: BrowseArgs): Promise<{ items: Card[]; more: boolean }> {
  if (MOCK) return mockBrowse(a);
  return browseRaw(a);
}

/* ---------------- one anime ---------------- */

const detailRaw = unstable_cache(
  async (id: number) => {
    const q = `query($id:Int){ Media(id:$id,type:ANIME){ ${CARD} title{romaji english native} bannerImage description(asHtml:false)
      season status duration studios(isMain:true){nodes{name}} trailer{id site}
      recommendations(perPage:12,sort:RATING_DESC){nodes{mediaRecommendation{ ${CARD} isAdult }}} } }`;
    type R = RawCard & {
      bannerImage: string | null; description: string | null; season: string | null; status: string | null; duration: number | null;
      studios: { nodes: { name: string }[] }; trailer: { id: string; site: string } | null;
      recommendations: { nodes: { mediaRecommendation: (RawCard & { isAdult: boolean }) | null }[] };
    };
    const d = await gql<{ Media: R | null }>(q, { id });
    const m = d.Media;
    if (!m) return null;
    const site = m.trailer?.site?.toLowerCase();
    const detail: Detail = {
      ...toCard(m),
      romaji: m.title.romaji,
      native: m.title.native || null,
      banner: m.bannerImage,
      description: cleanDescription(m.description || ""),
      studio: m.studios.nodes[0]?.name || null,
      season: m.season,
      status: m.status,
      duration: m.duration,
      trailer: m.trailer && (site === "youtube" || site === "dailymotion") ? { id: m.trailer.id, site } : null,
      recs: m.recommendations.nodes
        .map((n) => n.mediaRecommendation)
        .filter((r): r is RawCard & { isAdult: boolean } => !!r && !r.isAdult)
        .map(toCard),
    };
    return detail;
  },
  ["anilist-detail"],
  { revalidate: 86400 },
);

export async function anime(id: number): Promise<Detail | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  if (MOCK) return mockDetail(id);
  return detailRaw(id);
}

/* ---------------- helpers ---------------- */

export function cleanDescription(s: string) {
  return s
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\(Source:[^)]*\)/gi, "")
    .replace(/\[Written by[^\]]*\]/gi, "")
    .replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    // Drop the editors' notes at the end ("*This includes the following episodes…", "Note: …") and their lists.
    .split(/\n\s*\n/)
    .reduce<{ out: string[]; cut: boolean }>((a, para) => {
      if (a.out.length && /^\s*(\*|notes?\s*:|\(notes?)/i.test(para)) a.cut = true;
      if (!a.cut) a.out.push(para.trim());
      return a;
    }, { out: [], cut: false })
    .out.join("\n\n");
}

export function currentSeason(d = new Date()): { season: Season; year: number } {
  const m = d.getMonth();
  const season: Season = m < 3 ? "WINTER" : m < 6 ? "SPRING" : m < 9 ? "SUMMER" : "FALL";
  return { season, year: d.getFullYear() };
}

export const SEASONS: Season[] = ["WINTER", "SPRING", "SUMMER", "FALL"];
export const seasonName = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/* ---------------- offline mode (ANILIST_MOCK=1) ----------------
   For working on the site without internet: uses a built-in catalogue and
   drawn placeholder posters instead of AniList. Never used in production. */

type Fx = (typeof fixtures)[number];
const fxCard = (f: Fx): Card => ({
  id: f.id, title: f.title, cover: `/api/mock-cover/${f.id}`, color: f.color, format: f.format, year: f.year,
  episodes: f.episodes, score: 70 + (f.id % 25), genres: f.genres,
});

function mockBrowse(a: BrowseArgs) {
  let list = fixtures.slice();
  if (a.search) list = list.filter((f) => f.title.toLowerCase().includes(a.search!.toLowerCase()));
  if (a.year) list = list.filter((f) => f.year === a.year);
  if (a.genre) list = list.filter((f) => f.genres.includes(a.genre!));
  if (a.format) list = list.filter((f) => f.format === a.format);
  if (a.sort === "START_DATE_DESC") list.sort((x, y) => y.year - x.year);
  if (a.sort === "TITLE_ROMAJI") list.sort((x, y) => x.title.localeCompare(y.title));
  if (a.sort === "SCORE_DESC") list.sort((x, y) => (y.id % 25) - (x.id % 25));
  if (a.sort === "TRENDING_DESC") list.sort((x, y) => y.year - x.year || x.id - y.id);
  const per = a.perPage || 30, p = a.page || 1;
  return { items: list.slice((p - 1) * per, p * per).map(fxCard), more: list.length > p * per };
}

function mockDetail(id: number): Detail | null {
  const f = fixtures.find((x) => x.id === id);
  if (!f) return null;
  return {
    ...fxCard(f), romaji: f.title, native: null, banner: null, description: f.description, studio: f.studio,
    season: null, status: "FINISHED", duration: f.format === "MOVIE" ? 110 : 24,
    trailer: { id: "M7lc1UVf-VE", site: "youtube" },
    recs: fixtures.filter((x) => x.id !== id && x.genres.some((g) => f.genres.includes(g))).slice(0, 12).map(fxCard),
  };
}

export function mockFixture(id: number) {
  return fixtures.find((x) => x.id === id) || null;
}
