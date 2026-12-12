"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { toggle } from "@/lib/db";
import type { List, Log, Profile as P, Status } from "@/lib/types";
import { stars } from "@/lib/utils";
import { useAuth } from "@/components/AuthProvider";
import Avatar from "@/components/Avatar";
import ListCard from "@/components/ListCard";
import Poster from "@/components/Poster";
import ReviewCard from "@/components/ReviewCard";
import StoryMaker from "@/components/story/StoryMaker";
import TasteMatch from "@/components/TasteMatch";
import { useToast } from "@/components/Toast";
import Icon from "@/components/Icon";

const TABS = ["profile", "reviews", "watchlist", "lists", "likes"] as const;
type Tab = (typeof TABS)[number];

export default function Profile({ handle }: { handle: string }) {
  const sb = supabase();
  const { user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const sp = useSearchParams();
  const tab = (TABS.includes(sp.get("tab") as Tab) ? sp.get("tab") : "profile") as Tab;
  const [p, setP] = useState<P | null | undefined>(undefined);
  const [logs, setLogs] = useState<Log[]>([]);
  const [st, setSt] = useState<Status[]>([]);
  const [lists, setLists] = useState<List[]>([]);
  const [fol, setFol] = useState({ followers: [] as string[], following: 0 });
  const [story, setStory] = useState<"receipt" | "top4" | null>(null);

  const load = useCallback(async () => {
    if (!sb) return;
    const { data: prof } = await sb.from("profiles").select("*").eq("handle", handle).maybeSingle();
    setP((prof as P) || null);
    if (!prof) return;
    const [l, s, li, f1, f2] = await Promise.all([
      sb.from("logs").select("*, profiles!logs_user_id_fkey(handle,name,avatar_url)").eq("user_id", prof.id).order("watched_on", { ascending: false }).order("created_at", { ascending: false }).limit(200),
      sb.from("anime_status").select("*").eq("user_id", prof.id).order("updated_at", { ascending: false }).limit(1000),
      sb.from("lists").select("*, profiles!lists_user_id_fkey(handle,name,avatar_url), list_items(anime_id,title,cover,position)").eq("user_id", prof.id).order("updated_at", { ascending: false }),
      sb.from("follows").select("follower_id").eq("following_id", prof.id),
      sb.from("follows").select("following_id", { count: "exact", head: true }).eq("follower_id", prof.id),
    ]);
    setLogs((l.data as Log[]) || []);
    setSt((s.data as Status[]) || []);
    setLists((li.data as List[]) || []);
    setFol({ followers: (f1.data || []).map((r) => r.follower_id), following: f2.count || 0 });
  }, [sb, handle]);

  useEffect(() => {
    // Async fetch: state is set after the requests return.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  if (!sb) return <div className="wrap"><p className="status" style={{ marginTop: 40 }}>Profiles appear once the database is connected.</p></div>;
  if (p === undefined) return <div className="wrap"><p className="mono" style={{ marginTop: 40 }}>Loading…</p></div>;
  if (p === null) return <div className="wrap"><h1 className="pagehead">Profile not found</h1><p className="empty">No one goes by @{handle}.</p></div>;

  const me = user?.id === p.id;
  const following = !!user && fol.followers.includes(user.id);
  const watched = st.filter((s) => s.watched);
  const year = new Date().getFullYear();
  const thisYear = new Set(logs.filter((l) => l.watched_on.startsWith(String(year))).map((l) => l.anime_id)).size;
  const reviews = logs.filter((l) => l.review);
  const wl = st.filter((s) => s.watchlist);
  const liked = st.filter((s) => s.liked);
  const go = (t: Tab) => router.replace(t === "profile" ? `/u/${handle}` : `/u/${handle}?tab=${t}`, { scroll: false });

  const follow = async () => {
    if (!user) return router.push(`/login?next=/u/${handle}`);
    const next = !following;
    setFol((f) => ({ ...f, followers: next ? [...f.followers, user.id] : f.followers.filter((x) => x !== user.id) }));
    try {
      await toggle("follows", { follower_id: user.id, following_id: p.id }, next);
      toast(next ? `Following ${p.name || p.handle}` : "Unfollowed");
    } catch {
      toast("Couldn't update");
      load();
    }
  };

  return (
    <div className="wrap">
      <div className="ph">
        <Avatar name={p.name || p.handle} url={p.avatar_url} size={84} />
        <div className="who">
          <h1 style={{ fontSize: 40 }}>{p.name || p.handle}</h1>
          <div className="mono">@{p.handle}</div>
          {p.bio && <p className="bio">{p.bio}</p>}
          <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
            {me ? (
              <>
                <Link className="btn sm" href="/settings">Edit profile</Link>
                <button className="btn sm grad" onClick={() => setStory(logs.some((l) => Date.now() - new Date(l.watched_on).getTime() < 7 * 86400000) ? "receipt" : "top4")}><Icon name="share" size={15} /> Share to story</button>
              </>
            ) : (
              <button className={`btn sm ${following ? "on" : "go"}`} onClick={follow}>{following ? "Following" : "Follow"}</button>
            )}
          </div>
        </div>
        <div className="stats">
          <div><b>{watched.length}</b><span className="mono">Anime</span></div>
          <div><b>{thisYear}</b><span className="mono">{year}</span></div>
          <div><b>{lists.length}</b><span className="mono">Lists</span></div>
          <div><b>{fol.following}</b><span className="mono">Following</span></div>
          <div><b>{fol.followers.length}</b><span className="mono">Followers</span></div>
        </div>
      </div>

      {user && !me && <TasteMatch otherId={p.id} name={p.name || p.handle} />}

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => go(t)}>{t}</button>
        ))}
        <Link href={`/u/${handle}/diary`}>Diary</Link>
      </div>

      {tab === "profile" && (
        <>
          <h2 className="sec"><span>Favourites</span></h2>
          {p.favs?.length ? (
            <div className="grid g4" style={{ maxWidth: 640 }}>{p.favs.map((f) => <Poster key={f.id} a={f} />)}</div>
          ) : (
            <p className="empty">{me ? <>Pick your four favourites in <Link href="/settings">Settings</Link>.</> : "No favourites yet."}</p>
          )}
          <h2 className="sec"><span>Recent activity</span><Link href={`/u/${handle}/diary`}>Diary</Link></h2>
          {logs.length ? (
            <div className="grid">
              {logs.slice(0, 6).map((l) => (
                <Poster key={l.id} a={{ id: l.anime_id, title: l.title, cover: l.cover }} sub={<span className="stars">{stars(l.rating)}{l.liked ? <> <Icon name="heart" size={12} fill /></> : null}{l.review ? " ≡" : ""}</span>} />
              ))}
            </div>
          ) : (
            <p className="empty">Nothing logged yet.</p>
          )}
          {reviews.length > 0 && (
            <>
              <h2 className="sec"><span>Recent reviews</span></h2>
              {reviews.slice(0, 3).map((r) => <ReviewCard key={r.id} log={r} />)}
            </>
          )}
        </>
      )}
      {tab === "reviews" && (reviews.length ? reviews.map((r) => <ReviewCard key={r.id} log={r} />) : <p className="empty">No reviews yet.</p>)}
      {tab === "watchlist" &&
        (wl.length ? <div className="grid">{wl.map((s) => <Poster key={s.anime_id} a={{ id: s.anime_id, title: s.title, cover: s.cover }} />)}</div> : <p className="empty">Watchlist is empty.</p>)}
      {tab === "lists" &&
        (lists.length ? <div className="lists">{lists.map((l) => <ListCard key={l.id} list={l} />)}</div> : <p className="empty">{me ? <>No lists yet. <Link href="/list/new">Make one</Link>.</> : "No lists yet."}</p>)}
      {tab === "likes" &&
        (liked.length ? <div className="grid">{liked.map((s) => <Poster key={s.anime_id} a={{ id: s.anime_id, title: s.title, cover: s.cover }} />)}</div> : <p className="empty">No liked anime yet.</p>)}

      {story && <StoryMaker start={story} onClose={() => setStory(null)} />}
    </div>
  );
}
