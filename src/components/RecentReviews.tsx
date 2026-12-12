"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { Log, Status } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import ReviewCard from "./ReviewCard";

export default function RecentReviews({ animeId, limit = 6 }: { animeId?: number; limit?: number }) {
  const sb = supabase();
  const { user } = useAuth();
  const [rows, setRows] = useState<Log[] | null>(null);
  const [seen, setSeen] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (!sb) return;
    let q = sb.from("logs").select("*, profiles!logs_user_id_fkey(handle,name,avatar_url)").not("review", "is", null).neq("review", "").order("created_at", { ascending: false }).limit(limit);
    if (animeId) q = q.eq("anime_id", animeId);
    q.then(({ data }) => setRows((data as Log[]) || []));
  }, [sb, animeId, limit]);
  // On an anime page, the reader's own progress drives the spoiler shield.
  useEffect(() => {
    if (!sb || !user || !animeId) return;
    sb.from("anime_status").select("watched,progress").eq("user_id", user.id).eq("anime_id", animeId).maybeSingle()
      .then(({ data }) => {
        const s = data as Pick<Status, "watched" | "progress"> | null;
        setSeen(s?.watched ? Infinity : s?.progress || 0);
      });
  }, [sb, user, animeId]);
  useEffect(() => {
    if (!animeId) return;
    const on = (e: Event) => {
      const s = (e as CustomEvent<Status>).detail;
      if (s?.anime_id === animeId) setSeen(s.watched ? Infinity : s.progress || 0);
    };
    window.addEventListener("animelog:status", on);
    return () => window.removeEventListener("animelog:status", on);
  }, [animeId]);
  if (!sb) return <p className="empty">Reviews appear here once the site is connected to its database.</p>;
  if (!rows) return <p className="mono">Loading…</p>;
  if (!rows.length) return <p className="empty">No reviews yet. Be the first.</p>;
  return <div>{rows.map((r) => <ReviewCard key={r.id} log={r} showPoster={!animeId} seen={animeId && user ? seen : undefined} />)}</div>;
}
