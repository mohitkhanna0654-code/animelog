"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { rateEpisode } from "@/lib/db";
import type { Heat } from "@/lib/types";
import { stars } from "@/lib/utils";
import { useAuth } from "./AuthProvider";
import StarInput from "./StarInput";
import { useToast } from "./Toast";

/* A strip with one cell per episode, coloured by its average rating, so people can see
   where a show gets good before they start it. Signed-in people rate episodes by tapping a cell. */

const MAX_CELLS = 100; // long shows are grouped into ranges so the strip stays readable

type Cell = { from: number; to: number; avg: number | null; votes: number };

export function summarise(heat: Heat[]) {
  const rated = heat.filter((h) => h.votes > 0).sort((a, b) => a.episode - b.episode);
  if (rated.length < 3) return null;
  const mean = rated.reduce((s, h) => s + h.avg_rating, 0) / rated.length;
  const avg = (xs: Heat[]) => xs.reduce((s, h) => s + h.avg_rating, 0) / xs.length;
  // "Gets good": the first episode at or above the show's average whose next few episodes hold up too.
  let goodAt: number | null = null;
  if (avg(rated.slice(0, 3)) >= mean) goodAt = 1;
  else {
    const i = rated.findIndex((h, k) => k > 0 && h.avg_rating >= mean && avg(rated.slice(k, k + 3)) >= mean);
    if (i > 0) goodAt = rated[i].episode;
  }
  const minVotes = Math.min(2, Math.max(...rated.map((h) => h.votes)));
  const solid = rated.filter((h) => h.votes >= minVotes);
  const peak = solid.reduce((a, b) => (b.avg_rating > a.avg_rating ? b : a));
  const low = solid.reduce((a, b) => (b.avg_rating < a.avg_rating ? b : a));
  return { goodAt, peak, low: low.avg_rating < mean - 0.5 ? low : null };
}

function cells(heat: Heat[], total: number): Cell[] {
  const by = new Map(heat.map((h) => [h.episode, h]));
  const size = Math.ceil(total / MAX_CELLS);
  const out: Cell[] = [];
  for (let from = 1; from <= total; from += size) {
    const to = Math.min(total, from + size - 1);
    let sum = 0, votes = 0;
    for (let e = from; e <= to; e++) {
      const h = by.get(e);
      if (h) { sum += h.avg_rating * h.votes; votes += h.votes; }
    }
    out.push({ from, to, avg: votes ? sum / votes : null, votes });
  }
  return out;
}

export default function EpisodeHeat({ animeId, episodes }: { animeId: number; episodes: number | null }) {
  const sb = supabase();
  const { user } = useAuth();
  const toast = useToast();
  const [heat, setHeat] = useState<Heat[] | null>(null);
  const [mine, setMine] = useState<Record<number, number>>({});
  const [pick, setPick] = useState<number | null>(null); // exact episode being rated
  const [range, setRange] = useState<[number, number] | null>(null); // the cell it came from
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!sb) return;
    sb.rpc("episode_heat", { a: animeId }).then(({ data }) => setHeat(((data as Heat[]) || []).map((h) => ({ ...h, avg_rating: Number(h.avg_rating) }))));
  }, [sb, animeId, tick]);

  useEffect(() => {
    if (!sb || !user) return;
    sb.from("episode_ratings").select("episode,rating").eq("user_id", user.id).eq("anime_id", animeId)
      .then(({ data }) => setMine(Object.fromEntries((data || []).map((r) => [r.episode, r.rating]))));
  }, [sb, user, animeId, tick]);

  const total = useMemo(() => {
    const seen = Math.max(0, ...(heat || []).map((h) => h.episode), ...Object.keys(mine).map(Number));
    return Math.max(episodes || 0, seen, episodes ? 0 : 12);
  }, [heat, mine, episodes]);
  const strip = useMemo(() => cells(heat || [], total), [heat, total]);
  // Colour each cell against this show's own range, so the ups and downs stand out.
  const level = useMemo(() => {
    const v = strip.filter((c) => c.avg !== null).map((c) => c.avg as number);
    const lo = Math.min(...v), hi = Math.max(...v);
    return (x: number) => (hi - lo >= 1 ? Math.round(18 + ((x - lo) / (hi - lo)) * 82) : Math.round(18 + ((x - 1) / 9) * 82));
  }, [strip]);
  const sum = useMemo(() => summarise(heat || []), [heat]);

  if (!sb) return null; // no database connected yet

  const rate = async (v: number) => {
    if (!user || !pick) return;
    const prev = mine;
    setMine((m) => { const n = { ...m }; if (v) n[pick] = v; else delete n[pick]; return n; });
    try {
      await rateEpisode(user.id, animeId, pick, v || null);
      toast(v ? `Episode ${pick} rated` : `Rating for episode ${pick} removed`);
      setTick((t) => t + 1);
    } catch {
      setMine(prev);
      toast("Couldn't save. Try again.");
    }
  };

  return (
    <section className="heat" aria-label="Episode ratings">
      <div className="heat-head">
        <div className="mono">Episode heat</div>
        {sum ? (
          <div className="heat-tags">
            {sum.goodAt === 1 ? <span>Good from episode 1</span> : sum.goodAt ? <span>Gets good at <b>ep {sum.goodAt}</b></span> : null}
            <span>Peak <b>ep {sum.peak.episode}</b> · {stars(Math.round(sum.peak.avg_rating))}</span>
            {sum.low && <span>Slowest <b>ep {sum.low.episode}</b></span>}
          </div>
        ) : (
          <p className="heat-empty">{heat === null ? "Loading…" : "Not enough episode ratings yet. Rate episodes as you watch and this strip shows where the show gets good."}</p>
        )}
      </div>
      <div className="heat-strip" role="list">
        {strip.map((c, i) => {
          const label = c.from === c.to ? `Episode ${c.from}` : `Episodes ${c.from}–${c.to}`;
          const lvl = c.avg === null ? 0 : level(c.avg);
          const my = c.from === c.to ? mine[c.from] : undefined;
          return (
            <button key={c.from} role="listitem" className={`hc ${c.avg === null ? "none" : ""} ${range?.[0] === c.from ? "pick" : ""} ${my ? "mine" : ""}`}
              style={{ ["--lvl" as string]: `${lvl}%`, animationDelay: `${Math.min(i, 60) * 12}ms` }}
              title={`${label}: ${c.avg === null ? "no ratings yet" : `${stars(Math.round(c.avg))} from ${c.votes} ${c.votes === 1 ? "rating" : "ratings"}`}${my ? ` · you: ${stars(my)}` : ""}`}
              aria-label={`${label}, ${c.avg === null ? "no ratings" : `average ${(c.avg / 2).toFixed(1)} of 5`}`}
              onClick={() => {
                if (!user) return toast("Sign in to rate episodes");
                const same = range && range[0] === c.from;
                setRange(same ? null : [c.from, c.to]);
                setPick(same ? null : c.from);
              }}>
              {strip.length <= 30 && <span>{c.from}</span>}
            </button>
          );
        })}
      </div>
      {pick !== null && user && (
        <div className="heat-rate">
          {range && range[1] > range[0] ? (
            <label>Your rating for episode{" "}
              <input type="number" min={range[0]} max={range[1]} value={pick} aria-label="Episode number"
                onChange={(e) => setPick(Math.max(range[0], Math.min(range[1], Number(e.target.value) || range[0])))} />
            </label>
          ) : (
            <span>Your rating for <b>episode {pick}</b></span>
          )}
          <StarInput value={mine[pick] || 0} onChange={rate} />
        </div>
      )}
    </section>
  );
}
