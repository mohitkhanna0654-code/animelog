"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { Log, Status } from "@/lib/types";
import { stars } from "@/lib/utils";
import { useAuth } from "./AuthProvider";
import Poster from "./Poster";
import Icon from "@/components/Icon";

/* Signed out: the LOG / RATE / LIST welcome. Signed in: friends' latest and your watchlist. */
export default function HomeForYou() {
  const sb = supabase();
  const { user, profile, ready } = useAuth();
  const [friends, setFriends] = useState<Log[]>([]);
  const [wl, setWl] = useState<Status[]>([]);

  useEffect(() => {
    if (!sb || !user) return;
    (async () => {
      const { data: f } = await sb.from("follows").select("following_id").eq("follower_id", user.id);
      const ids = (f || []).map((r) => r.following_id);
      if (ids.length) {
        const { data } = await sb.from("logs").select("*, profiles!logs_user_id_fkey(handle,name,avatar_url)").in("user_id", ids).order("created_at", { ascending: false }).limit(12);
        setFriends((data as Log[]) || []);
      }
      const { data: w } = await sb.from("anime_status").select("*").eq("user_id", user.id).eq("watchlist", true).order("updated_at", { ascending: false }).limit(12);
      setWl((w as Status[]) || []);
    })();
  }, [sb, user]);

  if (!ready) return null;
  if (!user || !profile)
    return (
      <>
        <div className="welcome" aria-hidden="true">
          <div>Log</div>
          <div>Rate</div>
          <div>List</div>
        </div>
        <div className="welcome-foot">
          <div>
            <div className="serif">Track anime you&apos;ve watched. Save those you want to see.</div>
            <div style={{ color: "var(--ink)", fontSize: 14 }}>Half-star ratings, a diary, reviews, ranked lists, friends, and story cards for Instagram and Snapchat.</div>
          </div>
          <Link href="/login" className="btn go">Create your profile</Link>
        </div>
      </>
    );

  return (
    <>
      {friends.length > 0 && (
        <>
          <h2 className="sec"><span>New from friends</span><Link href="/activity">Activity</Link></h2>
          <div className="row">
            {friends.map((l) => (
              <Poster key={l.id} a={{ id: l.anime_id, title: l.title, cover: l.cover }}
                sub={<><span className="t">{l.profiles?.name || l.profiles?.handle}</span><span className="stars">{stars(l.rating)}{l.liked ? <> <Icon name="heart" size={12} fill /></> : null}</span></>} />
            ))}
          </div>
        </>
      )}
      <h2 className="sec"><span>Your watchlist</span><Link href={`/u/${profile.handle}?tab=watchlist`}>All</Link></h2>
      {wl.length ? (
        <div className="row">{wl.map((s) => <Poster key={s.anime_id} a={{ id: s.anime_id, title: s.title, cover: s.cover }} />)}</div>
      ) : (
        <p className="empty">Nothing saved yet. Tap the clock on any anime to add it to your watchlist.</p>
      )}
    </>
  );
}
