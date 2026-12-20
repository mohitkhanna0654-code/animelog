"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { Log, Mini, Status } from "@/lib/types";
import { parseDay } from "@/lib/utils";
import { useAuth } from "../AuthProvider";
import Modal from "../Modal";
import { useToast } from "../Toast";
import { canDraw, drawStory, STYLES, type Pick, type StoryData, type StyleId } from "./draw";
import Icon from "@/components/Icon";
import PickSlots from "@/components/PickSlots";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type Props = {
  anime?: Mini;
  episodes?: number | null;
  rating?: number;
  picks?: Pick[];
  picksTitle?: string;
  top?: Pick[];
  topTitle?: string;
  start?: StyleId;
  onClose: () => void;
};

/* "Share to story": pick a style, tweak the words, then share straight to Instagram (phone) or save the PNG. */
export default function StoryMaker({ anime, episodes, rating = 0, picks, picksTitle, top: topIn, topTitle: topTitleIn, start, onClose }: Props) {
  const sb = supabase();
  const { user, profile } = useAuth();
  const toast = useToast();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [style, setStyle] = useState<StyleId>(start || (anime ? "now" : picks?.length ? "polaroid" : "top4"));
  const [busy, setBusy] = useState(true);
  const [loaded, setLoaded] = useState(!sb || !user);
  const [episode, setEpisode] = useState(1);
  const [note, setNote] = useState("");
  const [quote, setQuote] = useState("");
  const [stars, setStars] = useState(rating);
  const [liked, setLiked] = useState(false);
  const [rewatch, setRewatch] = useState(false);
  const [topTitle, setTopTitle] = useState(topTitleIn || "4 anime that changed me");
  const [pTitle, setPTitle] = useState(picksTitle || "cozy picks ☁︎");
  const [top, setTop] = useState<Pick[]>(topIn || []);
  const [wl, setWl] = useState<Pick[]>([]);
  const [myPicks, setMyPicks] = useState<Pick[] | null>(null); // null until the person edits the polaroid slots
  const [week, setWeek] = useState<Pick[]>([]);
  const [weekLabel, setWeekLabel] = useState("");

  // Pull the signed-in person's favourites, watchlist, this week's diary and their review of this anime.
  useEffect(() => {
    if (!sb || !user) return;
    (async () => {
      const since = new Date(Date.now() - 6 * 86400000);
      const sinceStr = `${since.getFullYear()}-${String(since.getMonth() + 1).padStart(2, "0")}-${String(since.getDate()).padStart(2, "0")}`;
      const [st, wk, mine] = await Promise.all([
        sb.from("anime_status").select("*").eq("user_id", user.id).order("updated_at", { ascending: false }).limit(200),
        sb.from("logs").select("*").eq("user_id", user.id).gte("watched_on", sinceStr).order("watched_on", { ascending: true }).limit(7),
        anime ? sb.from("logs").select("*").eq("user_id", user.id).eq("anime_id", anime.id).order("created_at", { ascending: false }).limit(1) : Promise.resolve({ data: [] }),
      ]);
      const rows = (st.data || []) as Status[];
      const rate = new Map(rows.map((r) => [r.anime_id, r.rating]));
      const favs = (profile?.favs || []).map((f) => ({ ...f, rating: rate.get(f.id) || null }));
      const best = rows.filter((r) => r.rating).sort((a, b) => (b.rating || 0) - (a.rating || 0));
      const fill = [...favs];
      for (const b of best) if (fill.length < 4 && !fill.some((x) => x.id === b.anime_id)) fill.push({ id: b.anime_id, title: b.title, cover: b.cover, rating: b.rating });
      if (!topIn?.length) setTop(fill.slice(0, 4));
      setWl(rows.filter((r) => r.watchlist).slice(0, 3).map((r) => ({ id: r.anime_id, title: r.title, cover: r.cover })));
      const logs = (wk.data || []) as Log[];
      setWeek(logs.map((l) => ({ id: l.anime_id, title: l.title, cover: l.cover, rating: l.rating, day: DAYS[parseDay(l.watched_on).getDay()] })));
      const fmt = (d: Date) => d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
      setWeekLabel(`${fmt(since)} – ${fmt(new Date())}`);
      const last = ((mine.data || []) as Log[])[0];
      if (last) {
        if (last.review) setQuote(last.review.length > 160 ? last.review.slice(0, 157) + "…" : last.review);
        if (last.rating && !rating) setStars(last.rating);
        setLiked(last.liked);
        setRewatch(last.rewatch);
      }
      setLoaded(true);
    })();
  }, [sb, user, profile, anime, rating, topIn?.length]);

  const data: StoryData = useMemo(() => ({
    handle: profile?.handle || "animelog",
    anime: anime ? { ...anime } : undefined,
    episode, episodes, note: note.trim(),
    rating: stars, liked, rewatch, quote: quote.trim(),
    top, topTitle,
    picks: myPicks ?? (picks?.length ? picks : wl), picksTitle: pTitle,
    week, weekLabel,
  }), [profile, anime, episode, episodes, note, stars, liked, rewatch, quote, top, topTitle, picks, wl, myPicks, pTitle, week, weekLabel]);

  // If the chosen style has nothing to show (e.g. empty watchlist), fall back to the first one that does.
  // Polaroid and Top 4 stay selectable when empty, because you can fill them right here.
  const editable = (id: StyleId) => !!user && (id === "polaroid" || id === "top4");
  const usable = (id: StyleId) => canDraw(id, data) || editable(id);
  const shown: StyleId = usable(style) ? style : STYLES.find((s) => canDraw(s.id, data))?.id || style;
  const empty = !canDraw(shown, data);

  useEffect(() => {
    if (!loaded || !canvas.current || !canDraw(shown, data)) return;
    let live = true;
    const t = setTimeout(() => {
      setBusy(true);
      drawStory(canvas.current!, shown, data).finally(() => live && setBusy(false));
    }, 120);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [shown, data, loaded]);

  // Small live previews of every style, drawn off-screen after the main preview settles.
  const [thumbs, setThumbs] = useState<Partial<Record<StyleId, string>>>({});
  useEffect(() => {
    if (!loaded) return;
    let live = true;
    const t = setTimeout(async () => {
      const big = document.createElement("canvas");
      const small = document.createElement("canvas");
      small.width = 216;
      small.height = 384;
      const sc = small.getContext("2d")!;
      for (const st of STYLES) {
        if (!live) return;
        if (!canDraw(st.id, data)) continue;
        try {
          await drawStory(big, st.id, data);
          sc.clearRect(0, 0, 216, 384);
          sc.drawImage(big, 0, 0, 216, 384);
          const url = small.toDataURL("image/jpeg", 0.72);
          if (live) setThumbs((m) => ({ ...m, [st.id]: url }));
        } catch {
          /* leave the plain tile */
        }
      }
    }, 700);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [data, loaded]);

  const blob = () => new Promise<Blob | null>((res) => canvas.current!.toBlob(res, "image/png"));
  const name = `animelog-${shown}.png`;

  const save = async () => {
    const b = await blob();
    if (!b) return;
    const url = URL.createObjectURL(b);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast("Saved. Add it to your Instagram or Snapchat story from your photos");
  };

  // The phone's share sheet lists every app that takes photos, Instagram and Snapchat included.
  const share = async (app: "Instagram" | "Snapchat") => {
    const b = await blob();
    if (!b) return;
    const file = new File([b], name, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      toast(app === "Snapchat" ? "Pick Snapchat, then add it to My Story" : "Pick Instagram, then Story");
      try {
        await navigator.share({ files: [file] });
      } catch {
        /* closed the share sheet */
      }
    } else save();
  };

  // Phones and tablets: share straight to apps. Desktop browsers that can share (e.g. Chrome on Windows) still get Save.
  const isPhone = typeof navigator !== "undefined" && !!navigator.canShare && window.matchMedia("(pointer: coarse)").matches;

  return (
    <Modal title="Share to your story" onClose={onClose} wide>
      <div className="story">
        <div className="pv">
          <canvas ref={canvas} style={empty ? { visibility: "hidden" } : undefined} width={1080} height={1920} aria-label="Story preview" />
          {empty ? <div className="busy mono">{isPhone ? "Tap" : "Click"} + to add anime</div> : busy && <div className="busy mono">Drawing…</div>}
        </div>
        <div>
          <div className="mono">Style</div>
          <div className="styles">
            {STYLES.map((s) => {
              const ok = usable(s.id);
              return (
                <button key={s.id} className={shown === s.id ? "on" : ""} disabled={!ok} onClick={() => setStyle(s.id)} aria-pressed={shown === s.id}
                  title={ok ? s.hint : s.id === "receipt" ? "Log something this week first" : s.id === "top4" ? "Pick favourites in Settings or rate some anime" : "Add anime to your watchlist first"}>
                  <span className="th">
                    {thumbs[s.id] && canDraw(s.id, data) ? <img src={thumbs[s.id]} alt="" /> : <span className="ph">{ok ? <Icon name="plus" size={18} /> : <Icon name="lock" size={16} />}</span>}
                  </span>
                  <b>{s.name}</b>
                </button>
              );
            })}
          </div>
          <div className="stylehint mono">{STYLES.find((x) => x.id === shown)?.hint}</div>

          {shown === "now" && (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, alignItems: "end" }}>
                <div>
                  <label htmlFor="se">Episode</label>
                  <input id="se" type="number" min={1} max={episodes || 9999} value={episode} onChange={(e) => setEpisode(Math.max(1, Number(e.target.value) || 1))} />
                </div>
                <span className="mono" style={{ paddingBottom: 14 }}>{episodes ? `of ${episodes}` : ""}</span>
              </div>
              <label htmlFor="sn">A line about it</label>
              <input id="sn" value={note} maxLength={60} onChange={(e) => setNote(e.target.value)} placeholder="the soundtrack is unreal" />
            </>
          )}
          {(shown === "finished" || shown === "score") && (
            <>
              <label htmlFor="sq">Your take</label>
              <textarea id="sq" value={quote} maxLength={200} onChange={(e) => setQuote(e.target.value)} placeholder="I cried at every single episode." style={{ minHeight: 80 }} />
              <label className="ck"><input type="checkbox" checked={liked} onChange={(e) => setLiked(e.target.checked)} /> <Icon name="heart" size={15} /> Liked</label>
              <label className="ck"><input type="checkbox" checked={rewatch} onChange={(e) => setRewatch(e.target.checked)} /> Rewatch</label>
              <label>Stars (1–10 half stars)</label>
              <input type="range" min={0} max={10} value={stars} onChange={(e) => setStars(Number(e.target.value))} aria-label="Rating" />
            </>
          )}
          {shown === "top4" && (
            <>
              <label htmlFor="st">Headline</label>
              <input id="st" value={topTitle} maxLength={40} onChange={(e) => setTopTitle(e.target.value)} />
              <label>Your 4 <span className="opt">choose a poster to swap it, + to add</span></label>
              <PickSlots items={top.slice(0, 4)} max={4} onChange={setTop} />
            </>
          )}
          {shown === "polaroid" && (
            <>
              <label htmlFor="sp">Headline</label>
              <input id="sp" value={pTitle} maxLength={24} onChange={(e) => setPTitle(e.target.value)} />
              <label>Your 3 picks <span className="opt">choose a poster to swap it, + to add</span></label>
              <PickSlots items={(data.picks || []).slice(0, 3)} max={3} onChange={setMyPicks} />
            </>
          )}
          {shown === "receipt" && <p className="mono" style={{ marginTop: 8 }}>Your diary from the last 7 days.</p>}

          <div className="storybar">
            <div className="acts storyacts">
              {isPhone && <button className="btn grad" onClick={() => share("Instagram")} disabled={busy || empty}><Icon name="share" /> Instagram</button>}
              {isPhone && <button className="btn snap" onClick={() => share("Snapchat")} disabled={busy || empty}><Icon name="share" /> Snapchat</button>}
              <button className={`btn ${isPhone ? "" : "go"}`} onClick={save} disabled={busy || empty}><Icon name="download" /> Save image</button>
            </div>
            <div className="howto">
              {isPhone ? <>Pick the app in the share list, then add it to your story.</> : <>Save it, send it to your phone, then post it from your photos.</>}
            </div>
          </div>
          {!user && <p className="mono" style={{ marginTop: 10 }}>Sign in to unlock My top 4, Polaroid picks and Weekly receipt.</p>}
        </div>
      </div>
    </Modal>
  );
}
