"use client";
import { useState } from "react";
import type { Mini } from "@/lib/types";
import AnimeSearch from "./AnimeSearch";
import { PosterImg } from "./Poster";

/* A row of poster slots. Tap + (or a poster) to search right there; × removes. */
export default function PickSlots({ items, max, onChange, placeholder = "Search for an anime" }: { items: Mini[]; max: number; onChange: (next: Mini[]) => void; placeholder?: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const pick = (a: Mini) => {
    const next = [...items];
    if (open !== null && open < items.length) next[open] = a;
    else next.push(a);
    onChange(next.slice(0, max));
    setOpen(null);
  };
  return (
    <div className="slots">
      <div className="slotgrid" style={{ gridTemplateColumns: `repeat(${max}, minmax(0, 128px))` }}>
        {Array.from({ length: max }, (_, i) => {
          const it = items[i];
          const slot = it ? i : items.length; // empty slots fill from the left
          return (
            <div key={i} className={`slot ${open === slot && (it || i === items.length) ? "on" : ""}`}>
              <button type="button" className="pc" onClick={() => setOpen(open === slot ? null : slot)} aria-label={it ? `Replace ${it.title}` : "Add an anime"}>
                {it ? <PosterImg title={it.title} cover={it.cover} /> : <span className="noimg plus" aria-hidden>+</span>}
              </button>
              {it && (
                <button type="button" className="x" aria-label={`Remove ${it.title}`} onClick={() => { onChange(items.filter((_, k) => k !== i)); setOpen(null); }}>×</button>
              )}
            </div>
          );
        })}
      </div>
      {open !== null && (
        <div className="slotsearch">
          <AnimeSearch autoFocus onPick={pick} exclude={items.map((f) => f.id)} placeholder={open < items.length ? `Replace ${items[open].title}` : placeholder} />
          <button type="button" className="linkbtn" onClick={() => setOpen(null)}>Cancel</button>
        </div>
      )}
    </div>
  );
}
