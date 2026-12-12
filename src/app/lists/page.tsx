"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { List } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import ListCard from "@/components/ListCard";

export default function Lists() {
  const sb = supabase();
  const { user } = useAuth();
  const [lists, setLists] = useState<List[] | null>(null);
  useEffect(() => {
    sb?.from("lists").select("*, profiles!lists_user_id_fkey(handle,name,avatar_url), list_items(anime_id,title,cover,position)").eq("public", true).order("updated_at", { ascending: false }).limit(60)
      .then(({ data }) => setLists((data as List[]) || []));
  }, [sb]);
  return (
    <div className="wrap">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 16, marginTop: 40, flexWrap: "wrap" }}>
        <h1 style={{ textTransform: "uppercase" }}>Lists</h1>
        <Link className="btn go" href={user ? "/list/new" : "/login?next=/list/new"}>+ New list</Link>
      </div>
      <p className="serif" style={{ color: "var(--ink)", marginTop: 8 }}>Ranked countdowns, seasonal picks and comfort watches from the community.</p>
      {!sb ? <p className="status">Lists appear once the database is connected.</p>
        : !lists ? <p className="mono">Loading…</p>
        : lists.length ? <div className="lists" style={{ marginTop: 26 }}>{lists.map((l) => <ListCard key={l.id} list={l} />)}</div>
        : <p className="empty" style={{ marginTop: 26 }}>No lists yet. Start the first one.</p>}
    </div>
  );
}
