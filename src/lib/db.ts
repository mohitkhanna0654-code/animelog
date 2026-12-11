"use client";
import { supabase } from "./supabase/client";
import type { Mini, Status } from "./types";

/* Small write helpers. Row-level security in supabase/schema.sql makes sure
   people can only change their own rows. */

const need = () => {
  const sb = supabase();
  if (!sb) throw new Error("The database isn't connected yet.");
  return sb;
};

export async function saveStatus(uid: string, a: Mini, patch: Partial<Pick<Status, "watched" | "liked" | "watchlist" | "rating" | "progress">>) {
  const sb = need();
  const genres = a.genres?.length ? { genres: a.genres.slice(0, 12) } : {};
  const { data, error } = await sb
    .from("anime_status")
    .upsert({ user_id: uid, anime_id: a.id, title: a.title, cover: a.cover, ...genres, ...patch, updated_at: new Date().toISOString() }, { onConflict: "user_id,anime_id" })
    .select()
    .single();
  if (error) throw error;
  return data as Status;
}

export type LogInput = {
  watched_on: string;
  rating: number | null;
  liked: boolean;
  rewatch: boolean;
  review: string;
  spoiler: boolean;
  episode: number | null;
};

export async function addLog(uid: string, a: Mini, l: LogInput) {
  const sb = need();
  const { error } = await sb.from("logs").insert({
    user_id: uid, anime_id: a.id, title: a.title, cover: a.cover, ...l, review: l.review.trim() || null,
  });
  if (error) throw error;
  const patch: Partial<Status> = { watched: true, watchlist: false };
  if (l.rating) patch.rating = l.rating;
  if (l.liked) patch.liked = true;
  if (l.episode) patch.progress = l.episode;
  return saveStatus(uid, a, patch);
}

export async function toggle(table: "review_likes" | "list_likes" | "follows", row: Record<string, string>, on: boolean) {
  const sb = need();
  if (on) {
    const { error } = await sb.from(table).upsert(row);
    if (error) throw error;
  } else {
    let q = sb.from(table).delete();
    for (const [k, v] of Object.entries(row)) q = q.eq(k, v);
    const { error } = await q;
    if (error) throw error;
  }
}

// Rate one episode (1–10, half stars), or clear the rating with null.
export async function rateEpisode(uid: string, animeId: number, episode: number, rating: number | null) {
  const sb = need();
  const q = rating
    ? sb.from("episode_ratings").upsert({ user_id: uid, anime_id: animeId, episode, rating, updated_at: new Date().toISOString() }, { onConflict: "user_id,anime_id,episode" })
    : sb.from("episode_ratings").delete().eq("user_id", uid).eq("anime_id", animeId).eq("episode", episode);
  const { error } = await q;
  if (error) throw error;
}
