import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="wrap" style={{ textAlign: "center", padding: "90px 0" }}>
      <div className="mono">404 · reel missing</div>
      <h1 style={{ margin: "12px 0", textTransform: "uppercase" }}>Nothing here</h1>
      <Link className="btn go" href="/browse">Browse anime</Link>
    </div>
  );
}
