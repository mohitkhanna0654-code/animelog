"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Card } from "@/lib/anilist";
import { fmtFormat } from "@/lib/utils";
import Icon from "@/components/Icon";

/* Trending reel: blurred official poster as the background, title slams in, auto-advances. */
export default function Hero({ items, synopses }: { items: Card[]; synopses: Record<number, string> }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [x0, setX0] = useState<number | null>(null);
  useEffect(() => {
    if (paused || items.length < 2) return;
    const t = setTimeout(() => setI((x) => (x + 1) % items.length), 6500);
    return () => clearTimeout(t);
  }, [i, paused, items.length]);
  if (!items.length) return null;
  const h = items[i];

  return (
    <section className="hero" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} aria-roledescription="carousel"
      onTouchStart={(e) => setX0(e.touches[0].clientX)}
      onTouchEnd={(e) => {
        // Swipe left or right to change the slide.
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0;
        setX0(null);
        if (Math.abs(dx) > 40) setI((v) => (v + (dx < 0 ? 1 : items.length - 1)) % items.length);
      }}>
      {items.map((x, k) => (
        <div key={x.id} className={`bg ${k === i ? "" : "out"}`} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={x.cover} alt="" />
        </div>
      ))}
      <div className="shade" />
      <div className="gridbg" />
      <div className="hud" aria-hidden="true">
        <i /><i /><i /><i />
        <span className="tl">TRENDING ON ANIMELOG</span>
        <span className="tr">REEL {String(i + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span>
      </div>
      <div className="wrap in" key={h.id}>
        <div>
          <div className="mono slam" style={{ color: "#ffffffc0" }}>
            {[h.year, fmtFormat(h.format), h.genres.slice(0, 2).join(" · ")].filter(Boolean).join(" — ")}
          </div>
          <h1 className="slam" style={{ animationDelay: ".08s" }}>
            {h.title.split(" ").map((w, k) => (
              <span className="w" key={k}>{w}&nbsp;</span>
            ))}
          </h1>
          {synopses[h.id] && <p className="syn slam" style={{ animationDelay: ".16s" }}>{synopses[h.id]}</p>}
          <div className="acts slam" style={{ animationDelay: ".24s" }}>
            <Link href={`/anime/${h.id}`} className="btn">View {h.format === "MOVIE" ? "film" : "series"}</Link>
            <Link href={`/anime/${h.id}#trailer`} className="btn alt"><Icon name="play" size={14} /> Trailer</Link>
          </div>
          <div className="dots" role="tablist">
            {items.map((x, k) => (
              <button key={x.id} className={k === i ? "on" : ""} onClick={() => setI(k)} aria-label={`Show ${x.title}`} aria-selected={k === i} role="tab" />
            ))}
          </div>
        </div>
        <div className="card slam" style={{ animationDelay: ".12s" }}>
          <Link href={`/anime/${h.id}`} className="pc">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={h.cover} alt={h.title} />
            <span className="vf" />
          </Link>
        </div>
      </div>
    </section>
  );
}
