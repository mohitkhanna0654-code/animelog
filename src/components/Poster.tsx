import Link from "next/link";
import { fmtFormat } from "@/lib/utils";

type P = { id: number; title: string; cover: string | null; year?: number | null; format?: string | null };

/* Official AniList poster with the Animelog viewfinder frame. */
export function PosterImg({ title, cover, eager }: { title: string; cover: string | null; eager?: boolean }) {
  return cover ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={cover} alt={title} loading={eager ? "eager" : "lazy"} decoding="async" />
  ) : (
    <div className="noimg">{title}</div>
  );
}

export default function Poster({ a, sub, eager }: { a: P; sub?: React.ReactNode; eager?: boolean }) {
  return (
    <div className="cell">
      <Link href={`/anime/${a.id}`} className="pc" title={a.title}>
        <PosterImg title={a.title} cover={a.cover} eager={eager} />
        <span className="vf" aria-hidden="true" />
      </Link>
      {sub !== undefined ? (
        <div className="meta">{sub}</div>
      ) : (
        <div className="meta">
          <span className="t">{a.title}</span>
          <span className="mono">{[a.year, fmtFormat(a.format)].filter(Boolean).join(" · ")}</span>
        </div>
      )}
    </div>
  );
}
