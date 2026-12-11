"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { Compat } from "@/lib/types";
import { PosterImg } from "./Poster";

/* How close your ratings are to someone else's, shown on their profile. */
const RING = 2 * Math.PI * 34;
export default function TasteMatch({ otherId, name }: { otherId: string; name: string }) {
  const sb = supabase();
  const [c, setC] = useState<Compat | null>(null);

  useEffect(() => {
    if (!sb) return;
    sb.rpc("taste_compat", { other: otherId }).then(({ data }) => setC((data as Compat[] | null)?.[0] || null));
  }, [sb, otherId]);

  if (!c) return null;
  if (c.pct === null)
    return <p className="tm-empty">Rate a few anime you&apos;ve both seen to find out how your taste compares with {name}.</p>;

  const word = c.pct >= 85 ? "Taste twins" : c.pct >= 70 ? "Very similar taste" : c.pct >= 55 ? "Some overlap" : "Opposite tastes";
  return (
    <section className="tm" aria-label={`Taste match with ${name}`}>
      <div className="tm-ring">
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <circle cx="40" cy="40" r="34" className="bg" />
          <circle cx="40" cy="40" r="34" className="fg" style={{ ["--off" as string]: `${RING * (1 - c.pct / 100)}` }} />
        </svg>
        <b>{c.pct}%</b>
      </div>
      <div className="tm-txt">
        <div className="mono">Taste match</div>
        <div className="tm-word">{word}</div>
        <div className="tm-sub">{c.shared} anime you&apos;ve both rated</div>
      </div>
      {c.both_loved.length > 0 && (
        <div className="tm-loved">
          <div className="mono">You both loved</div>
          <div className="tm-posters">
            {c.both_loved.map((a) => (
              <Link key={a.id} href={`/anime/${a.id}`} className="pc" title={a.title}><PosterImg title={a.title} cover={a.cover} /></Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
