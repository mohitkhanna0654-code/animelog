"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { List, ListItem, Mini } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import AnimeSearch from "@/components/AnimeSearch";
import { PosterImg } from "@/components/Poster";
import { useToast } from "@/components/Toast";

export default function ListEditor() {
  const sb = supabase();
  const { user, ready } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const sp = useSearchParams();
  const edit = sp.get("edit");
  const add = Number(sp.get("add"));
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [ranked, setRanked] = useState(false);
  const [pub, setPub] = useState(true);
  const [items, setItems] = useState<Mini[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!sb || !edit) return;
    sb.from("lists").select("*, list_items(*)").eq("id", edit).maybeSingle().then(({ data }) => {
      const l = data as List | null;
      if (!l) return;
      setTitle(l.title);
      setDesc(l.description);
      setRanked(l.ranked);
      setPub(l.public);
      setItems((l.list_items || []).sort((a: ListItem, b: ListItem) => a.position - b.position).map((i) => ({ id: i.anime_id, title: i.title, cover: i.cover })));
    });
  }, [sb, edit]);

  useEffect(() => {
    if (!add) return;
    fetch(`/api/mini/${add}`).then((r) => (r.ok ? r.json() : null)).then((a) => a && setItems((x) => (x.some((i) => i.id === a.id) ? x : [...x, a])));
  }, [add]);

  if (!ready) return null;
  if (!user) return <div className="wrap"><h1 className="pagehead">New list</h1><p className="status"><Link href="/login?next=/list/new"><b>Sign in</b></Link> to make a list.</p></div>;

  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const n = items.slice();
    [n[i], n[j]] = [n[j], n[i]];
    setItems(n);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sb || !title.trim()) return;
    setBusy(true);
    const row = { title: title.trim().slice(0, 120), description: desc.trim().slice(0, 2000), ranked, public: pub, user_id: user.id, updated_at: new Date().toISOString() };
    const res = edit ? await sb.from("lists").update(row).eq("id", edit).select().single() : await sb.from("lists").insert(row).select().single();
    if (res.error || !res.data) {
      setBusy(false);
      return toast("Couldn't save the list");
    }
    const id = res.data.id as string;
    await sb.from("list_items").delete().eq("list_id", id);
    if (items.length) {
      const { error } = await sb.from("list_items").insert(items.map((a, k) => ({ list_id: id, anime_id: a.id, title: a.title, cover: a.cover, position: k })));
      if (error) {
        setBusy(false);
        return toast("Saved the list but not its anime. Try again.");
      }
    }
    toast("List saved");
    router.push(`/list/${id}`);
  };

  return (
    <div className="wrap" style={{ maxWidth: 760 }}>
      <h1 style={{ marginTop: 40, textTransform: "uppercase" }}>{edit ? "Edit list" : "New list"}</h1>
      <form onSubmit={save}>
        <label htmlFor="lt">Name</label>
        <input id="lt" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} placeholder="Summer 2023 favourites" />
        <label htmlFor="ld">Description</label>
        <textarea id="ld" value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={2000} style={{ minHeight: 80 }} />
        <label className="ck"><input type="checkbox" checked={ranked} onChange={(e) => setRanked(e.target.checked)} /> Ranked (show numbers)</label>
        <label className="ck"><input type="checkbox" checked={pub} onChange={(e) => setPub(e.target.checked)} /> Public</label>
        <label>Anime</label>
        <AnimeSearch onPick={(a) => setItems((x) => (x.some((i) => i.id === a.id) ? x : [...x, a]))} exclude={items.map((i) => i.id)} placeholder="Add an anime" />
        <div className="li-edit" style={{ marginTop: 12 }}>
          {items.map((a, i) => (
            <div className="it" key={a.id}>
              <span className="mono">{i + 1}</span>
              <span className="pc"><PosterImg title={a.title} cover={a.cover} /></span>
              <span>{a.title}</span>
              <span className="ops">
                <button type="button" className="btn ghost sm" onClick={() => move(i, -1)} aria-label={`Move ${a.title} up`}>↑</button>
                <button type="button" className="btn ghost sm" onClick={() => move(i, 1)} aria-label={`Move ${a.title} down`}>↓</button>
                <button type="button" className="btn ghost sm" onClick={() => setItems(items.filter((x) => x.id !== a.id))} aria-label={`Remove ${a.title}`}>×</button>
              </span>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 24, display: "flex", gap: 10 }}>
          <button className="btn go" disabled={busy || !title.trim()}>{busy ? "Saving…" : "Save list"}</button>
          <button type="button" className="btn ghost" onClick={() => router.back()}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
