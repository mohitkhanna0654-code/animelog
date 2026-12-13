"use client";
import Link from "next/link";

/* If loading an anime fails, say so and offer a retry instead of a blank page. */
export default function AnimeError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap" style={{ textAlign: "center", padding: "80px 0" }}>
      <h1 className="pagehead">Couldn&apos;t load this anime</h1>
      <p className="mono" style={{ textTransform: "none" }}>The anime database is busy. It usually works again in a few seconds.</p>
      <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 18 }}>
        <button className="btn go" onClick={reset}>Try again</button>
        <Link className="btn" href="/browse">Browse anime</Link>
      </div>
    </div>
  );
}
