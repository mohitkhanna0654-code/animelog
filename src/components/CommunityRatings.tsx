"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { plural } from "@/lib/utils";
import Icon from "@/components/Icon";

export default function CommunityRatings({ animeId }: { animeId: number }) {
  const sb = supabase();
  const [d, setD] = useState<{ ratings: number[]; watched: number; liked: number } | null>(null);
  useEffect(() => {
    sb?.from("anime_status").select("rating,watched,liked").eq("anime_id", animeId).limit(5000).then(({ data }) => {
      const rows = data || [];
      setD({
        ratings: rows.map((r) => r.rating).filter(Boolean) as number[],
        watched: rows.filter((r) => r.watched).length,
        liked: rows.filter((r) => r.liked).length,
      });
    });
  }, [sb, animeId]);
  if (!d) return null;
  const n = d.ratings.length;
  const avg = n ? d.ratings.reduce((a, b) => a + b, 0) / n / 2 : 0;
  const bins = Array.from({ length: 10 }, (_, i) => d.ratings.filter((r) => r === i + 1).length);
  const max = Math.max(1, ...bins);
  if (!n && !d.watched && !d.liked) {
    return (
      <div className="avg-empty">
        <div className="mono">Ratings</div>
        <p>No ratings yet. Be the first to rate it.</p>
      </div>
    );
  }
  return (
    <div style={{ marginTop: 18 }}>
      <div className="mono cnt"><Icon name="eye" size={14} /> {d.watched} · <Icon name="heart" size={14} /> {d.liked}</div>
      <div className="avgbox">
        <div style={{ flex: 1 }}>
          <div className="mono">Ratings</div>
          <div className="hist" aria-hidden="true">{bins.map((b, i) => <i key={i} className={b ? "on" : ""} style={{ height: `${(b / max) * 100}%` }} />)}</div>
          <div className="mono" style={{ fontSize: 10, marginTop: 4 }}>{plural(n, "rating")}</div>
        </div>
        {n > 0 && <b>{avg.toFixed(1)}</b>}
      </div>
    </div>
  );
}

