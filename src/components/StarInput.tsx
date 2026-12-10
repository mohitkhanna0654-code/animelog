"use client";

/* Half-star rating input: value 1..10 (1 = ½★, 10 = ★★★★★). Picking the current value again clears it. */
export default function StarInput({ value, onChange, small }: { value: number; onChange: (v: number) => void; small?: boolean }) {
  const pick = (v: number) => onChange(value === v ? 0 : v);
  const half = (v: number, side: "left" | "right") => (
    <span
      className="h"
      style={{ [side]: 0 }}
      role="radio"
      aria-checked={value === v}
      aria-label={`${v / 2} stars`}
      tabIndex={0}
      onClick={() => pick(v)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pick(v);
        }
      }}
    />
  );
  return (
    <div className={`starin ${small ? "sm" : ""}`} role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((s) => {
        const full = value >= s * 2, isHalf = value === s * 2 - 1;
        return (
          <span key={s} className="st">
            ★
            <span className="f" style={{ width: full ? "100%" : isHalf ? "50%" : "0%" }}>★</span>
            {half(s * 2 - 1, "left")}
            {half(s * 2, "right")}
          </span>
        );
      })}
    </div>
  );
}
