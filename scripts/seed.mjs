// Fills a fresh Animelog database with 5 demo members, diaries, reviews, lists and follows,
// so the site feels alive on day one. Run once:  npm run seed
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.
import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";

if (existsSync(".env.local"))
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.");
  process.exit(1);
}
const sb = createClient(url, key, { auth: { persistSession: false } });

const IDS = [154587, 1, 21519, 199, 113415, 523, 21827, 437, 164, 4224, 127230, 20464, 5114, 16498, 101922, 21507, 9253, 47];

// Titles and official posters straight from AniList.
async function anilist() {
  const q = `query($ids:[Int]){Page(perPage:50){media(id_in:$ids,type:ANIME){id title{romaji english} coverImage{extraLarge}}}}`;
  const r = await fetch("https://graphql.anilist.co", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ query: q, variables: { ids: IDS } }) });
  const j = await r.json();
  return new Map(j.data.Page.media.map((m) => [m.id, { id: m.id, title: m.title.english || m.title.romaji, cover: m.coverImage.extraLarge }]));
}

const PEOPLE = [
  { handle: "aiko", name: "Aiko Tanaka", bio: "Slice of life and Ghibli forever. I rate generously and cry easily." },
  { handle: "marcus", name: "Marcus Webb", bio: "Shonen enjoyer. Fight scenes are my love language." },
  { handle: "noor", name: "Noor Haddad", bio: "Psychological thrillers, Satoshi Kon, and anything that messes with my head." },
  { handle: "kenji", name: "Kenji Mori", bio: "Old-school mecha and 90s classics. Bebop is the GOAT." },
  { handle: "lena", name: "Lena Fischer", bio: "Seasonal watcher. I finish everything, even the bad ones." },
];

const LOGS = [
  ["aiko", 154587, 10, true, "Quietly devastating. The way it treats time and memory is unlike anything else. Episode 10 wrecked me."],
  ["aiko", 523, 10, true, "Pure comfort. The bus stop scene in the rain is perfect filmmaking."],
  ["aiko", 21827, 9, true, "I cried at every single letter."],
  ["aiko", 199, 10, true, null],
  ["aiko", 4224, 8, false, "Taiga and Ryuji grew on me so much. The ending earns it."],
  ["marcus", 113415, 9, true, "Sukuna is terrifying and MAPPA's fights are on another level."],
  ["marcus", 101922, 8, true, "Episode 19. That's the review."],
  ["marcus", 16498, 10, true, "The best payoff of any setup in anime. Rewatching season 1 after the ending hits different."],
  ["marcus", 127230, 8, false, null],
  ["marcus", 20464, 9, true, "Never thought volleyball could be this tense."],
  ["noor", 437, 10, true, "Still the scariest film about identity ever made. Kon was decades ahead."],
  ["noor", 9253, 10, true, "El Psy Kongroo. The second half is a masterclass in tension."],
  ["noor", 127230, 9, true, "Messy, mean and brilliant. Every episode ending is a different director's love letter."],
  ["noor", 21519, 8, false, null],
  ["kenji", 1, 10, true, "See you, space cowboy. Nothing has topped it in 25 years."],
  ["kenji", 47, 9, true, "Every frame is hand-drawn madness. The bike slide alone is worth it."],
  ["kenji", 5114, 10, true, "The perfect adaptation. Every arc lands."],
  ["kenji", 164, 9, false, null],
  ["lena", 154587, 9, true, "Fern and Stark deserve their own show."],
  ["lena", 21507, 8, true, "Funny, kind and the animation explodes when it matters."],
  ["lena", 21519, 9, true, "That comet sequence. The soundtrack carried me."],
  ["lena", 113415, 7, false, null],
];

const LISTS = [
  ["aiko", "Cozy Sunday watches", "For when you need a blanket and tea.", false, [523, 199, 21827, 4224]],
  ["noor", "Top 5 mind-benders", "Ranked. Watch with the lights on.", true, [437, 9253, 127230, 21519, 16498]],
  ["kenji", "Start here if you're new", "Classics that hooked a generation.", true, [1, 5114, 47, 164, 16498]],
  ["lena", "Summer 2023 standouts", "The season I'll remember.", false, [154587, 21507, 113415]],
];

const FOLLOWS = [["aiko", "lena"], ["aiko", "noor"], ["marcus", "kenji"], ["marcus", "lena"], ["noor", "aiko"], ["kenji", "marcus"], ["kenji", "noor"], ["lena", "aiko"], ["lena", "marcus"]];

async function main() {
  const A = await anilist();
  const ids = {};
  for (const p of PEOPLE) {
    const email = `demo+${p.handle}@animelog.example`;
    let { data, error } = await sb.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: p.name, preferred_username: p.handle } });
    if (error && /already/i.test(error.message)) {
      const list = await sb.auth.admin.listUsers({ perPage: 1000 });
      data = { user: list.data.users.find((u) => u.email === email) };
    } else if (error) throw error;
    ids[p.handle] = data.user.id;
    await sb.from("profiles").update({ handle: p.handle, name: p.name, bio: p.bio }).eq("id", data.user.id);
  }
  console.log("members ready");

  const day = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
  const logRows = LOGS.map(([h, id, rating, liked, review], i) => ({
    user_id: ids[h], anime_id: id, title: A.get(id)?.title || String(id), cover: A.get(id)?.cover || null,
    watched_on: day(i % 9), rating, liked, review, rewatch: i % 7 === 0, spoiler: false,
  }));
  await sb.from("logs").delete().in("user_id", Object.values(ids));
  const { data: logs, error: le } = await sb.from("logs").insert(logRows).select("id,user_id");
  if (le) throw le;

  const status = new Map();
  for (const r of logRows) status.set(r.user_id + r.anime_id, { user_id: r.user_id, anime_id: r.anime_id, title: r.title, cover: r.cover, watched: true, liked: r.liked, rating: r.rating, watchlist: false });
  for (const [h, id] of [["aiko", 1], ["aiko", 437], ["marcus", 154587], ["noor", 523], ["kenji", 154587], ["lena", 437]])
    status.set(ids[h] + id, { user_id: ids[h], anime_id: id, title: A.get(id)?.title, cover: A.get(id)?.cover, watched: false, liked: false, rating: null, watchlist: true });
  await sb.from("anime_status").upsert([...status.values()]);

  const favs = { aiko: [523, 154587, 199, 21827], marcus: [16498, 113415, 20464, 101922], noor: [437, 9253, 127230, 16498], kenji: [1, 5114, 47, 164], lena: [154587, 21519, 21507, 523] };
  for (const [h, f] of Object.entries(favs)) await sb.from("profiles").update({ favs: f.map((id) => A.get(id)).filter(Boolean) }).eq("id", ids[h]);

  await sb.from("lists").delete().in("user_id", Object.values(ids));
  for (const [h, title, description, ranked, items] of LISTS) {
    const { data: l } = await sb.from("lists").insert({ user_id: ids[h], title, description, ranked }).select().single();
    await sb.from("list_items").insert(items.map((id, k) => ({ list_id: l.id, anime_id: id, title: A.get(id)?.title || String(id), cover: A.get(id)?.cover, position: k })));
  }

  await sb.from("follows").upsert(FOLLOWS.map(([a, b]) => ({ follower_id: ids[a], following_id: ids[b] })));
  const reviewed = logs.filter((_, i) => LOGS[i][4]);
  const likes = [];
  reviewed.forEach((l, i) => PEOPLE.forEach((p, k) => (i + k) % 3 === 0 && ids[p.handle] !== l.user_id && likes.push({ user_id: ids[p.handle], log_id: l.id })));
  await sb.from("review_likes").upsert(likes);
  await sb.from("comments").insert([
    { log_id: reviewed[0].id, user_id: ids.lena, body: "Episode 10 got me too. Himmel 😭" },
    { log_id: reviewed[0].id, user_id: ids.marcus, body: "Okay fine, adding it to my watchlist." },
    { log_id: reviewed[5].id, user_id: ids.kenji, body: "The Shibuya arc is going to destroy you." },
  ]);
  console.log("done: 5 members, %d diary entries, %d lists", logRows.length, LISTS.length);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
