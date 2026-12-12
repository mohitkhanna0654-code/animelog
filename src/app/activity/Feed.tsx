"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { Log } from "@/lib/types";
import { ago, stars } from "@/lib/utils";
import { useAuth } from "@/components/AuthProvider";
import Avatar from "@/components/Avatar";
import { PosterImg } from "@/components/Poster";
import Icon from "@/components/Icon";

export default function Feed() {
  const sb = supabase();
  const { user, ready } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const tab = sp.get("tab") === "everyone" || !user ? "everyone" : "following";
  const [rows, setRows] = useState<Log[] | null>(null);
  const [none, setNone] = useState(false);

  useEffect(() => {
    if (!sb || !ready) return;
    (async () => {
      setRows(null);
      let q = sb.from("logs").select("*, profiles!logs_user_id_fkey(handle,name,avatar_url)").order("created_at", { ascending: false }).limit(60);
      if (tab === "following" && user) {
        const { data: f } = await sb.from("follows").select("following_id").eq("follower_id", user.id);
        const ids = (f || []).map((r) => r.following_id);
        setNone(!ids.length);
        if (!ids.length) return setRows([]);
        q = q.in("user_id", ids);
      }
      const { data } = await q;
      setRows((data as Log[]) || []);
    })();
  }, [sb, ready, user, tab]);

  return (
    <div className="wrap" style={{ maxWidth: 820 }}>
      <h1 style={{ marginTop: 40, textTransform: "uppercase" }}>Activity</h1>
      <div className="tabs">
        {user && <button className={tab === "following" ? "on" : ""} onClick={() => router.replace("/activity")}>Following</button>}
        <button className={tab === "everyone" ? "on" : ""} onClick={() => router.replace("/activity?tab=everyone")}>Everyone</button>
      </div>
      {!sb ? <p className="status">Activity appears once the database is connected.</p>
        : !rows ? <p className="mono">Loading…</p>
        : !rows.length ? <p className="empty">{none ? <>You&apos;re not following anyone yet. Find people in <Link href="/activity?tab=everyone">Everyone</Link>.</> : "Nothing here yet."}</p>
        : (
          <div className="feed">
            {rows.map((l) => {
              const p = l.profiles;
              const verb = l.review ? "reviewed" : l.rewatch ? "rewatched" : "watched";
              return (
                <div className="ev" key={l.id}>
                  <Avatar name={p?.name || p?.handle || "?"} url={p?.avatar_url} size={36} />
                  <div className="tx">
                    {p ? <Link href={`/u/${p.handle}`}>{p.name || p.handle}</Link> : "Someone"} {verb} <Link href={`/anime/${l.anime_id}`}>{l.title}</Link>{" "}
                    {l.rating ? <span className="stars">{stars(l.rating)}</span> : null} {l.liked && <span className="pk"><Icon name="heart" size={13} fill /></span>}
                    <div className="mono">{ago(l.created_at)}</div>
                  </div>
                  <Link href={`/anime/${l.anime_id}`} className="pc"><PosterImg title={l.title} cover={l.cover} /></Link>
                </div>
              );
            })}
          </div>
        )}
    </div>
  );
}
