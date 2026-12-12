"use client";
import { useState } from "react";
import { addLog } from "@/lib/db";
import type { Mini, Status } from "@/lib/types";
import { today } from "@/lib/utils";
import Modal from "./Modal";
import StarInput from "./StarInput";
import { useToast } from "./Toast";
import Icon from "@/components/Icon";

export default function LogModal({ uid, anime, initialRating, episodes, progress, onClose, onSaved }: {
  uid: string; anime: Mini; initialRating: number; episodes: number | null; progress: number;
  onClose: () => void; onSaved: (s: Status) => void;
}) {
  const toast = useToast();
  const [d, setD] = useState(today());
  const [r, setR] = useState(initialRating);
  const [liked, setLiked] = useState(false);
  const [rewatch, setRewatch] = useState(false);
  const [review, setReview] = useState("");
  const [spoiler, setSpoiler] = useState(false);
  // How far the review covers: where you are now, or the whole show once it's finished.
  const [ep, setEp] = useState(String(progress || episodes || ""));
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const s = await addLog(uid, anime, { watched_on: d, rating: r || null, liked, rewatch, review, spoiler, episode: Number(ep) > 0 ? Math.min(Number(ep), 5000) : null });
      toast(review.trim() ? "Review posted" : "Added to your diary");
      onSaved(s);
      onClose();
    } catch {
      toast("Couldn't save. Try again.");
      setBusy(false);
    }
  };

  return (
    <Modal title={`I watched ${anime.title}`} onClose={onClose}>
      <form onSubmit={save}>
        <div className="two">
          <div>
            <label htmlFor="ld">Watched on</label>
            <input id="ld" type="date" value={d} max={today()} onChange={(e) => setD(e.target.value)} required />
          </div>
          <div>
            <label>Rating</label>
            <StarInput value={r} onChange={setR} />
          </div>
        </div>
        <label className="ck"><input type="checkbox" checked={liked} onChange={(e) => setLiked(e.target.checked)} /> <Icon name="heart" size={15} /> Liked it</label>
        <label className="ck"><input type="checkbox" checked={rewatch} onChange={(e) => setRewatch(e.target.checked)} /> I&apos;ve watched this before</label>
        <label htmlFor="lr">Review (optional)</label>
        <textarea id="lr" value={review} onChange={(e) => setReview(e.target.value)} placeholder="What did you think?" maxLength={8000} />
        <div className="two">
          <div>
            <label htmlFor="lep">Watched up to episode</label>
            <input id="lep" type="number" inputMode="numeric" min={1} max={episodes || 5000} value={ep} onChange={(e) => setEp(e.target.value)} placeholder={episodes ? `1–${episodes}` : "e.g. 12"} />
          </div>
          <p className="hint">Readers who haven&apos;t reached this episode will see your review blurred.</p>
        </div>
        <label className="ck"><input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} /> Contains spoilers</label>
        <div className="acts">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn go" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </Modal>
  );
}
