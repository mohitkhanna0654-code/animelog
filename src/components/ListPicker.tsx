"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { List, Mini } from "@/lib/types";
import Modal from "./Modal";
import { useToast } from "./Toast";

export default function ListPicker({ uid, anime, onClose }: { uid: string; anime: Mini; onClose: () => void }) {
  const sb = supabase()!;
  const toast = useToast();
  const [lists, setLists] = useState<(List & { has: boolean; n: number })[] | null>(null);

  const load = async () => {
    const { data } = await sb.from("lists").select("*, list_items(anime_id)").eq("user_id", uid).order("updated_at", { ascending: false });
    setLists(((data || []) as (List & { list_items: { anime_id: number }[] })[]).map((l) => ({
      ...l, has: l.list_items.some((i) => i.anime_id === anime.id), n: l.list_items.length,
    })));
  };
  useEffect(() => {
    // Async fetch: state is set after the request returns, not synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flip = async (l: List & { has: boolean; n: number }) => {
    const r = l.has
      ? await sb.from("list_items").delete().eq("list_id", l.id).eq("anime_id", anime.id)
      : await sb.from("list_items").insert({ list_id: l.id, anime_id: anime.id, title: anime.title, cover: anime.cover, position: l.n });
    if (r.error) return toast("Couldn't update the list");
    await sb.from("lists").update({ updated_at: new Date().toISOString() }).eq("id", l.id);
    toast(l.has ? `Removed from ${l.title}` : `Added to ${l.title}`);
    load();
  };

  return (
    <Modal title={`Add ${anime.title} to lists`} onClose={onClose}>
      {!lists ? (
        <p className="mono">Loading…</p>
      ) : lists.length ? (
        lists.map((l) => (
          <label key={l.id} className="ck">
            <input type="checkbox" checked={l.has} onChange={() => flip(l)} /> {l.title} <span className="mono">· {l.n}</span>
          </label>
        ))
      ) : (
        <p className="empty">You don&apos;t have any lists yet.</p>
      )}
      <div className="acts">
        <Link className="btn" href={`/list/new?add=${anime.id}`}>+ New list</Link>
        <button className="btn go" onClick={onClose}>Done</button>
      </div>
    </Modal>
  );
}
