"use client";
import { useEffect, useState } from "react";
import type { Mini } from "@/lib/types";

type Hit = Mini & { year?: number | null };

/* Type-ahead search against AniList (through /api/search). */
export default function AnimeSearch({ onPick, placeholder = "Search for an anime", exclude = [], autoFocus }: { onPick: (a: Mini) => void; placeholder?: string; exclude?: number[]; autoFocus?: boolean }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [err, setErr] = useState("");
  const shown = q.trim().length < 2 ? [] : hits;
  useEffect(() => {
    if (q.trim().length < 2) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q.trim())}`, { signal: ctl.signal })
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d)) {
            setHits(d);
            setErr("");
          } else setErr("Search is unavailable right now.");
        })
        .catch(() => {});
    }, 250);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [q]);
  return (
    <div>
      <input
        value={q}
        autoFocus={autoFocus}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        enterKeyHint="search"
        onKeyDown={(e) => {
          // Enter picks the top result instead of submitting the surrounding form.
          if (e.key !== "Enter") return;
          e.preventDefault();
          const first = shown.find((h) => !exclude.includes(h.id));
          if (first) { onPick({ id: first.id, title: first.title, cover: first.cover }); setQ(""); setHits([]); }
        }}
      />
      {err && <p className="mono">{err}</p>}
      {shown.length > 0 && (
        <div className="found">
          {shown.filter((h) => !exclude.includes(h.id)).map((h) => (
            <button type="button" key={h.id} onClick={() => { onPick({ id: h.id, title: h.title, cover: h.cover }); setQ(""); setHits([]); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {h.cover ? <img src={h.cover} alt="" /> : <span style={{ width: 30 }} />}
              <span>{h.title} <span className="mono">{h.year || ""}</span></span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
