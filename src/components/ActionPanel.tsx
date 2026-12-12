"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { saveStatus } from "@/lib/db";
import type { Match, Mini, Status } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import ListPicker from "./ListPicker";
import LogModal from "./LogModal";
import StarInput from "./StarInput";
import StoryMaker from "./story/StoryMaker";
import { useToast } from "./Toast";
import Icon from "@/components/Icon";

const I = {
  eye: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>,
  heart: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20.5s-7.4-4.5-9.3-9.2C1.4 8 3.3 4.5 6.8 4.5c2.1 0 3.6 1.2 5.2 3 1.6-1.8 3.1-3 5.2-3 3.5 0 5.4 3.5 4.1 6.8-1.9 4.7-9.3 9.2-9.3 9.2z" /></svg>,
  clock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>,
};

export default function ActionPanel({ anime, episodes, hasTrailer }: { anime: Mini; episodes: number | null; hasTrailer: boolean }) {
  const [match, setMatch] = useState<Match | null>(null);
  const sb = supabase();
  const { user, ready } = useAuth();
  const toast = useToast();
  const path = usePathname();
  const [st, setSt] = useState<Status | null>(null);
  const [modal, setModal] = useState<"" | "log" | "lists" | "story">("");

  useEffect(() => {
    if (!sb || !user) return;
    sb.from("anime_status").select("*").eq("user_id", user.id).eq("anime_id", anime.id).maybeSingle().then(({ data }) => setSt((data as Status) || null));
    // Taste match: null until you've rated at least 3 anime.
    sb.rpc("anime_match", { target: anime.id, tgenres: anime.genres || [] }).then(({ data }) => setMatch((data as Match[] | null)?.[0] || null));
  }, [sb, user, anime.id, anime.genres]);

  const progress = st?.progress || 0;
  const step = (d: number) => {
    const next = Math.max(0, Math.min(episodes || 5000, progress + d));
    if (next === progress) return;
    const done = !!episodes && next === episodes;
    set({ progress: next, ...(done ? { watched: true, watchlist: false } : {}) }, done ? "Finished! Marked as watched" : next ? `Up to episode ${next}` : "Progress cleared");
  };

  const set = async (patch: Partial<Status>, msg: string) => {
    if (!user) return;
    const prev = st;
    setSt((s) => ({ ...(s || { watched: false, liked: false, watchlist: false, rating: null }), ...patch }) as Status);
    try {
      const saved = await saveStatus(user.id, anime, patch);
      setSt(saved);
      window.dispatchEvent(new CustomEvent("animelog:status", { detail: saved })); // reviews re-check the spoiler shield
      toast(msg);
    } catch {
      setSt(prev);
      toast("Couldn't save. Try again.");
    }
  };

  const signin = `/login?next=${encodeURIComponent(path)}`;

  if (ready && !user)
    return (
      <div className="pwrap">
      <Corners />
      <div className="panel">
        <div className="rate">
          <p style={{ margin: "4px 0 12px" }}>Sign in to log, rate or review this anime.</p>
          <Link href={signin} className="btn go">Sign in</Link>
        </div>
        <button className="rowbtn share" onClick={() => setModal("story")}><Row ic={<Icon name="share" />} tx="Share to story" /></button>
        {hasTrailer && <a className="rowbtn play" href="#trailer"><Row ic={<Icon name="play" />} tx="Watch trailer" /></a>}
        {modal === "story" && <StoryMaker anime={anime} episodes={episodes} onClose={() => setModal("")} />}
      </div>
      </div>
    );

  return (
    <div className="pwrap">
    <Corners />
    <div className="panel">
      {match && (
        <div className="match" title={match.basis === "people" ? `Based on ${match.n} people whose ratings are close to yours` : `Based on your ratings of ${match.n} similar anime`}>
          <b>{match.pct}%</b>
          <span>match for you<small>{match.basis === "people" ? `from ${match.n} people with your taste` : "from your genre ratings"}</small></span>
        </div>
      )}
      <div className="acts3">
        <button className={`w ${st?.watched ? "on" : ""}`} aria-pressed={!!st?.watched}
          onClick={() => set({ watched: !st?.watched, ...(st?.watched ? {} : { watchlist: false, ...(episodes ? { progress: episodes } : {}) }) }, st?.watched ? "Removed from watched" : "Marked as watched")}>
          {I.eye}{st?.watched ? "Watched" : "Watch"}
        </button>
        <button className={st?.liked ? "on" : ""} aria-pressed={!!st?.liked} onClick={() => set({ liked: !st?.liked }, st?.liked ? "Unliked" : "Liked")}>
          {I.heart}{st?.liked ? "Liked" : "Like"}
        </button>
        <button className={st?.watchlist ? "on" : ""} aria-pressed={!!st?.watchlist}
          onClick={() => set({ watchlist: !st?.watchlist }, st?.watchlist ? "Removed from watchlist" : "Added to watchlist")}>
          {I.clock}Watchlist
        </button>
      </div>
      <div className="rate">
        <div className="mono" style={{ marginBottom: 6 }}>{st?.rating ? "Your rating" : "Rate"}</div>
        <StarInput value={st?.rating || 0} onChange={(v) => set({ rating: v || null, ...(v ? { watched: true } : {}) }, v ? "Rating saved" : "Rating removed")} />
      </div>
      <div className="prog">
        <span className="mono">Watched up to</span>
        <div className="stepper">
          <button onClick={() => step(-1)} disabled={!progress} aria-label="One episode back">−</button>
          <output aria-live="polite">{progress ? <>Ep <b>{progress}</b></> : "Not started"}{episodes ? <small> / {episodes}</small> : null}</output>
          <button onClick={() => step(1)} disabled={!!episodes && progress >= episodes} aria-label="One more episode">+</button>
        </div>
        {episodes ? <div className="bar"><i style={{ width: `${Math.min(100, (progress / episodes) * 100)}%` }} /></div> : null}
      </div>
      <button className="rowbtn" onClick={() => setModal("log")}><Row ic={<Icon name="pen" />} tx="Review or log…" /></button>
      <button className="rowbtn" onClick={() => setModal("lists")}><Row ic={<Icon name="plus" />} tx="Add to lists…" /></button>
      <button className="rowbtn share" onClick={() => setModal("story")}><Row ic={<Icon name="share" />} tx="Share to story" /></button>
      {hasTrailer && <a className="rowbtn play" href="#trailer"><Row ic={<Icon name="play" />} tx="Watch trailer" /></a>}

      {modal === "log" && user && <LogModal uid={user.id} anime={anime} initialRating={st?.rating || 0} episodes={episodes} progress={progress} onClose={() => setModal("")} onSaved={setSt} />}
      {modal === "lists" && user && <ListPicker uid={user.id} anime={anime} onClose={() => setModal("")} />}
      {modal === "story" && <StoryMaker anime={anime} episodes={episodes} rating={st?.rating || 0} onClose={() => setModal("")} />}
    </div>
    </div>
  );
}

// Animated HUD corner ticks around the panel (decorative).
function Corners() {
  return <span className="pcorners" aria-hidden="true"><i /><i /><i /><i /></span>;
}

// Row button content: icon and label animate separately on hover.
function Row({ ic, tx }: { ic: React.ReactNode; tx: string }) {
  return <><span className="ic" aria-hidden="true">{ic}</span><span className="tx">{tx}</span></>;
}
