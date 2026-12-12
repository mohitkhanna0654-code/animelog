"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { Log } from "@/lib/types";
import { monYear, parseDay, stars } from "@/lib/utils";
import { useAuth } from "@/components/AuthProvider";
import { PosterImg } from "@/components/Poster";
import { useToast } from "@/components/Toast";
import Icon from "@/components/Icon";

export default function Diary({ params }: { params: Promise<{ handle: string }> }) {
  const handle = decodeURIComponent(use(params).handle).toLowerCase();
  const sb = supabase();
  const { user } = useAuth();
  const toast = useToast();
  const [owner, setOwner] = useState<{ id: string; name: string } | null | undefined>(undefined);
  const [logs, setLogs] = useState<Log[]>([]);

  useEffect(() => {
    if (!sb) return;
    (async () => {
      const { data: p } = await sb.from("profiles").select("id,name,handle").eq("handle", handle).maybeSingle();
      setOwner(p ? { id: p.id, name: p.name || p.handle } : null);
      if (!p) return;
      const { data } = await sb.from("logs").select("*").eq("user_id", p.id).order("watched_on", { ascending: false }).order("created_at", { ascending: false }).limit(1000);
      setLogs((data as Log[]) || []);
    })();
  }, [sb, handle]);

  const del = async (id: string) => {
    if (!confirm("Delete this diary entry?")) return;
    const { error } = await sb!.from("logs").delete().eq("id", id);
    if (error) return toast("Couldn't delete");
    setLogs((l) => l.filter((x) => x.id !== id));
    toast("Entry deleted");
  };

  if (!sb) return <div className="wrap"><p className="status" style={{ marginTop: 40 }}>The diary appears once the database is connected.</p></div>;
  if (owner === undefined) return <div className="wrap"><p className="mono" style={{ marginTop: 40 }}>Loading…</p></div>;
  if (!owner) return <div className="wrap"><p className="empty" style={{ marginTop: 40 }}>No one goes by @{handle}.</p></div>;
  const mine = user?.id === owner.id;
  const rows = logs.map((l, i) => ({ l, m: monYear(l.watched_on), show: i === 0 || monYear(logs[i - 1].watched_on) !== monYear(l.watched_on) }));

  return (
    <div className="wrap">
      <h1 style={{ marginTop: 40, textTransform: "uppercase" }}>{owner.name}&apos;s diary</h1>
      <p className="mono"><Link href={`/u/${handle}`}>← Profile</Link></p>
      {logs.length ? (
        <table className="dy">
          <thead>
            <tr><th>Month</th><th>Day</th><th /><th>Anime</th><th>Rating</th><th className="hide-s">Like</th><th className="hide-s">Rewatch</th><th className="hide-s">Review</th>{mine && <th />}</tr>
          </thead>
          <tbody>
            {rows.map(({ l, m, show }) => {
              return (
                <tr key={l.id}>
                  <td className="mo">{show ? m : ""}</td>
                  <td className="day">{parseDay(l.watched_on).getDate()}</td>
                  <td className="th"><Link href={`/anime/${l.anime_id}`} className="pc"><PosterImg title={l.title} cover={l.cover} /></Link></td>
                  <td className="tt"><Link href={`/anime/${l.anime_id}`}>{l.title}</Link></td>
                  <td className="stars">{stars(l.rating)}</td>
                  <td className="hide-s pk">{l.liked ? <Icon name="heart" size={14} fill /> : ""}</td>
                  <td className="hide-s">{l.rewatch ? <Icon name="repeat" size={14} /> : ""}</td>
                  <td className="hide-s">{l.review ? "≡" : ""}</td>
                  {mine && <td><button className="btn ghost sm" onClick={() => del(l.id)} aria-label={`Delete ${l.title} entry`}>Delete</button></td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <p className="empty">No diary entries yet.</p>
      )}
    </div>
  );
}
