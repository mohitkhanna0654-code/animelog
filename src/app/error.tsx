"use client";

/* Last-resort error screen for any page. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap" style={{ textAlign: "center", padding: "80px 0" }}>
      <h1 className="pagehead">Something went wrong</h1>
      <p className="mono" style={{ textTransform: "none" }}>Please try again in a moment.</p>
      <button className="btn go" style={{ marginTop: 18 }} onClick={reset}>Try again</button>
    </div>
  );
}
