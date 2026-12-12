"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { toggle } from "@/lib/db";
import type { List } from "@/lib/types";
import { fmtDay, plural } from "@/lib/utils";
import { useAuth } from "@/components/AuthProvider";
import Avatar from "@/components/Avatar";
import Poster from "@/components/Poster";
import StoryMaker from "@/components/story/StoryMaker";
import { useToast } from "@/components/Toast";
import Icon from "@/components/Icon";

export default function ListPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const sb = supabase();
  const { user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [l, setL] = useState<List | null | undefined>(undefined);
  const [likes, setLikes] = useState<string[]>([]);
  const [story, setStory] = useState(false);

  const valid = /^[0-9a-f-]{36}$/i.test(id);

  useEffect(() => {
    if (!sb || !valid) return;
    sb.from("lists").select("*, profiles!lists_user_id_fkey(handle,name,avatar_url), list_items(*)").eq("id", id).maybeSingle().then(({ data }) => setL((data as List) || null));
    sb.from("list_likes").select("user_id").eq("list_id", id).then(({ data }) => setLikes((data || []).map((r) => r.user_id)));
  }, [sb, id, valid]);

  if (!sb || !valid) return <div className="wrap"><h1 className="pagehead">List not found</h1><p className="empty">This list doesn&apos;t exist or is private.</p></div>;
  if (l === undefined) return <div className="wrap"><p className="mono" style={{ marginTop: 40 }}>Loading…</p></div>;
  if (!l) return <div className="wrap"><h1 className="pagehead">List not found</h1><p className="empty">This list doesn&apos;t exist or is private.</p></div>;
  const items = (l.list_items || []).slice().sort((a, b) => a.position - b.position);
  const mine = user?.id === l.user_id;
  const liked = !!user && likes.includes(user.id);
  const p = l.profiles;

  const like = async () => {
    if (!user) return router.push(`/login?next=/list/${id}`);
    const next = !liked;
    setLikes((x) => (next ? [...x, user.id] : x.filter((u) => u !== user.id)));
    await toggle("list_likes", { user_id: user.id, list_id: id }, next).catch(() => toast("Couldn't save"));
  };
  const del = async () => {
    if (!confirm("Delete this list?")) return;
    const { error } = await sb!.from("lists").delete().eq("id", id);
    if (error) return toast("Couldn't delete");
    toast("List deleted");
    router.push(p ? `/u/${p.handle}?tab=lists` : "/lists");
  };

  return (
    <div className="wrap">
      <div style={{ marginTop: 40 }}>
        <div className="mono">{l.ranked ? "Ranked list" : "List"} · {plural(items.length, "anime", "anime")} · updated {fmtDay(l.updated_at.slice(0, 10))}</div>
        <h1 style={{ marginTop: 8 }}>{l.title}</h1>
        {p && <div className="by" style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 10 }}><Avatar name={p.name || p.handle} url={p.avatar_url} size={26} /><Link href={`/u/${p.handle}`}>{p.name || p.handle}</Link></div>}
        {l.description && <p className="serif" style={{ marginTop: 14, maxWidth: 720, color: "#e2deea" }}>{l.description}</p>}
        <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
          <button className={`btn sm ${liked ? "on" : ""}`} onClick={like}><Icon name="heart" size={14} fill={liked} /> {likes.length} {likes.length === 1 ? "like" : "likes"}</button>
          {items.length > 0 && <button className="btn sm grad" onClick={() => setStory(true)}><Icon name="share" size={15} /> Share to story</button>}
          {mine && <Link className="btn sm" href={`/list/new?edit=${l.id}`}>Edit</Link>}
          {mine && <button className="btn sm danger" onClick={del}>Delete</button>}
        </div>
      </div>
      {items.length ? (
        <div className="grid" style={{ marginTop: 30 }}>
          {items.map((i, k) => (
            <Poster key={i.anime_id} a={{ id: i.anime_id, title: i.title, cover: i.cover }} sub={<span className="t">{l.ranked ? <b className="pk">{k + 1}. </b> : null}{i.title}</span>} />
          ))}
        </div>
      ) : (
        <p className="empty" style={{ marginTop: 30 }}>This list is empty.</p>
      )}
      {story && (
        <StoryMaker
          picks={items.map((i) => ({ id: i.anime_id, title: i.title, cover: i.cover }))}
          top={items.slice(0, 4).map((i) => ({ id: i.anime_id, title: i.title, cover: i.cover }))}
          topTitle={l.title}
          picksTitle={l.title.length <= 24 ? l.title : undefined}
          start={items.length >= 4 ? "top4" : "polaroid"}
          onClose={() => setStory(false)}
        />
      )}
    </div>
  );
}
