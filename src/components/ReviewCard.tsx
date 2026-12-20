"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { toggle } from "@/lib/db";
import type { Comment, Log } from "@/lib/types";
import { ago, fmtDay, stars } from "@/lib/utils";
import { useAuth } from "./AuthProvider";
import Avatar from "./Avatar";
import { PosterImg } from "./Poster";
import { useToast } from "./Toast";
import Icon from "@/components/Icon";

// seen: the last episode the reader has watched (Infinity once finished), when known.
export default function ReviewCard({ log, showPoster = true, seen }: { log: Log; showPoster?: boolean; seen?: number }) {
  const sb = supabase();
  const { user } = useAuth();
  const toast = useToast();
  const [likes, setLikes] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [showCm, setShowCm] = useState(false);
  const [cms, setCms] = useState<Comment[] | null>(null);
  const [body, setBody] = useState("");
  const [gone, setGone] = useState(false);
  const p = log.profiles;
  const name = p?.name || p?.handle || "Someone";
  const liked = !!user && likes.includes(user.id);
  const own = !!user && user.id === log.user_id;
  // Spoiler shield: hide reviews that go further than the reader has watched.
  const ahead = seen !== undefined && !!log.episode && log.episode > seen;
  const open = own || revealed || (!log.spoiler && !ahead);

  useEffect(() => {
    sb?.from("review_likes").select("user_id").eq("log_id", log.id).then(({ data }) => setLikes((data || []).map((r) => r.user_id)));
  }, [sb, log.id]);

  const loadCms = async () => {
    if (!sb) return;
    const { data } = await sb.from("comments").select("*, profiles!comments_user_id_fkey(handle,name,avatar_url)").eq("log_id", log.id).order("created_at");
    setCms((data as Comment[]) || []);
  };

  const like = async () => {
    if (!user) return toast("Sign in to like reviews");
    const next = !liked;
    setLikes((l) => (next ? [...l, user.id] : l.filter((x) => x !== user.id)));
    try {
      await toggle("review_likes", { user_id: user.id, log_id: log.id }, next);
    } catch {
      toast("Couldn't save that like");
    }
  };

  const post = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sb || !user || !body.trim()) return;
    const { error } = await sb.from("comments").insert({ log_id: log.id, user_id: user.id, body: body.trim() });
    if (error) return toast("Couldn't post the comment");
    setBody("");
    loadCms();
  };

  // Your own review can be deleted right where you see it, not only from the diary.
  const remove = async () => {
    if (!sb || !own || !confirm("Delete this review? This can't be undone.")) return;
    const { error } = await sb.from("logs").delete().eq("id", log.id);
    if (error) return toast("Couldn't delete it");
    setGone(true);
    toast("Review deleted");
  };

  if (gone) return null;
  return (
    <article className={`rv ${showPoster ? "" : "np"}`}>
      {showPoster && (
        <Link href={`/anime/${log.anime_id}`} className="pc" title={log.title}>
          <PosterImg title={log.title} cover={log.cover} />
        </Link>
      )}
      <div>
        {showPoster && (
          <div style={{ marginBottom: 4 }}>
            <Link href={`/anime/${log.anime_id}`}><b style={{ fontSize: 18 }}>{log.title}</b></Link>
          </div>
        )}
        <div className="by">
          <Avatar name={name} url={p?.avatar_url} size={24} />
          {p ? <Link href={`/u/${p.handle}`}>{name}</Link> : <span>{name}</span>}
          {log.rating ? <span className="stars">{stars(log.rating)}</span> : null}
          {log.liked && <span className="pk" title="Liked"><Icon name="heart" size={14} fill /></span>}
          {log.rewatch && <span className="mono" title="Rewatch"><Icon name="repeat" size={13} /> rewatch</span>}
          {log.episode ? <span className="mono epc" title={`This review covers up to episode ${log.episode}`}>to ep {log.episode}</span> : null}
          <span className="mono" title={fmtDay(log.watched_on)}>{ago(log.created_at)}</span>
        </div>
        {log.review &&
          (open ? (
            <div className="body">{log.review}</div>
          ) : (
            <button className={`spoil ${ahead ? "ahead" : ""}`} onClick={() => setRevealed(true)}>
              {ahead ? (
                <><b>Spoiler shield</b> This review covers up to episode {log.episode}. You&apos;re on {seen ? `episode ${seen}` : "episode 0"}. Tap to read it anyway.</>
              ) : (
                <>This review has spoilers. Tap to read it anyway.</>
              )}
            </button>
          ))}
        <div className="foot">
          <button className={liked ? "on" : ""} onClick={like}><Icon name="heart" size={14} fill={liked} /> {likes.length ? likes.length : ""} {likes.length === 1 ? "like" : "likes"}</button>
          <button
            onClick={() => {
              setShowCm((s) => !s);
              if (!cms) loadCms();
            }}
          >
            Comments{cms ? ` · ${cms.length}` : ""}
          </button>
          {own && <button className="del" onClick={remove} aria-label={`Delete your review of ${log.title}`}>Delete</button>}
        </div>
        {showCm && (
          <div className="cm">
            {(cms || []).map((c) => (
              <div key={c.id}>
                <Link href={`/u/${c.profiles?.handle}`}><b>{c.profiles?.name || c.profiles?.handle}</b></Link>{" "}
                <span className="mono">{ago(c.created_at)}</span>
                <div>{c.body}</div>
              </div>
            ))}
            {user ? (
              <form onSubmit={post}>
                <input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Add a comment" maxLength={2000} aria-label="Comment" />
                <button className="btn sm" disabled={!body.trim()}>Post</button>
              </form>
            ) : (
              <span className="mono"><Link href="/login">Sign in</Link> to comment</span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
