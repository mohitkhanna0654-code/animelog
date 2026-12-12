"use client";
import { useState } from "react";
import Icon from "@/components/Icon";

/* The anime's own trailer from AniList. Loads YouTube only after a tap (faster pages, no tracking until then). */
export default function Trailer({ trailer, title, poster }: { trailer: { id: string; site: "youtube" | "dailymotion" }; title: string; poster: string | null }) {
  const [play, setPlay] = useState(false);
  const src =
    trailer.site === "youtube"
      ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(trailer.id)}?autoplay=1&rel=0&playsinline=1`
      : `https://www.dailymotion.com/embed/video/${encodeURIComponent(trailer.id)}?autoplay=1`;
  const thumb = trailer.site === "youtube" ? `https://i.ytimg.com/vi/${encodeURIComponent(trailer.id)}/hqdefault.jpg` : poster;
  const external = trailer.site === "youtube" ? `https://www.youtube.com/watch?v=${encodeURIComponent(trailer.id)}` : `https://www.dailymotion.com/video/${encodeURIComponent(trailer.id)}`;

  return (
    <div className="trailer">
      {play ? (
        <iframe src={src} title={`${title} trailer`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      ) : (
        <button className="cover" onClick={() => setPlay(true)} aria-label={`Play the ${title} trailer`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {thumb && <img src={thumb} alt="" />}
          <span className="play" />
          <span className="lab">
            <span>
              <span className="mono sk">Official trailer</span>
              <b>{title}</b>
            </span>
          </span>
        </button>
      )}
      {!play && (
        <a className="ext mono" href={external} target="_blank" rel="noreferrer">
          <Icon name="play" size={13} /> {trailer.site === "youtube" ? "YouTube" : "Dailymotion"} <Icon name="ext" size={13} />
        </a>
      )}
    </div>
  );
}
