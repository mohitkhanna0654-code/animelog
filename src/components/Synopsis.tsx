"use client";
import { useState } from "react";

/* Long synopses fold to a few lines with "Read more", so the page doesn't open on a wall of text. */
export default function Synopsis({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 380;
  return (
    <div className="syn-wrap">
      <p className={`syn-full ${long && !open ? "fold" : ""}`}>{text}</p>
      {long && (
        <button className="more-btn mono" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}
