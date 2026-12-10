import Link from "next/link";
import type { List } from "@/lib/types";
import { plural } from "@/lib/utils";
import Avatar from "./Avatar";
import { PosterImg } from "./Poster";

export default function ListCard({ list }: { list: List }) {
  const items = (list.list_items || []).slice().sort((a, b) => a.position - b.position);
  const p = list.profiles;
  return (
    <div className="lc">
      <Link href={`/list/${list.id}`} className="stack" aria-label={list.title}>
        {items.slice(0, 5).map((i) => (
          <span className="pc" key={i.anime_id}><PosterImg title={i.title} cover={i.cover} /></span>
        ))}
        {!items.length && <span className="pc"><span className="noimg">Empty</span></span>}
      </Link>
      <h3><Link href={`/list/${list.id}`}>{list.title}</Link></h3>
      <div className="by">
        {p && <><Avatar name={p.name || p.handle} url={p.avatar_url} size={20} /><Link href={`/u/${p.handle}`}>{p.name || p.handle}</Link> · </>}
        <span>{plural(items.length, "anime", "anime")}</span>
        {!list.public && <span className="mono">· private</span>}
      </div>
    </div>
  );
}
