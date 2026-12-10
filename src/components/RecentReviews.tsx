"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { Log } from "@/lib/types";
import ReviewCard from "./ReviewCard";

export default function RecentReviews({ animeId, limit = 6 }: { animeId?: number; limit?: number }) {
  const sb = supabase();
  const [rows, setRows] = useState<Log[] | null>(null);
  useEffect(() => {
    if (!sb) return;
    let q = sb.from("logs").select("*, profiles(handle,name,avatar_url)").not("review", "is", null).neq("review", "").order("created_at", { ascending: false }).limit(limit);
    if (animeId) q = q.eq("anime_id", animeId);
    q.then(({ data }) => setRows((data as Log[]) || []));
  }, [sb, animeId, limit]);
  if (!sb) return <p className="empty">Reviews appear here once the site is connected to its database.</p>;
  if (!rows) return <p className="mono">Loading…</p>;
  if (!rows.length) return <p className="empty">No reviews yet. Be the first.</p>;
  return <div>{rows.map((r) => <ReviewCard key={r.id} log={r} showPoster={!animeId} />)}</div>;
}
