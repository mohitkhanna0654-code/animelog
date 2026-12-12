"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "./AuthProvider";
import Icon from "./Icon";
import { useToast } from "./Toast";

/* Settings → Account: email, password, download my data, sign out, delete account. */
const TABLES = ["profiles", "anime_status", "logs", "episode_ratings", "lists", "list_items", "comments", "review_likes", "list_likes", "follows"] as const;

export default function AccountBox({ user }: { user: User }) {
  const sb = supabase()!;
  const { signOut } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState("");
  const [confirm, setConfirm] = useState("");
  const hasPassword = (user.identities || []).some((i) => i.provider === "email");
  const via = (user.identities || []).map((i) => (i.provider === "email" ? "email" : i.provider[0].toUpperCase() + i.provider.slice(1))).join(" + ") || "email";

  const setPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.length < 8) return toast("Use at least 8 characters");
    setBusy("pw");
    const { error } = await sb.auth.updateUser({ password: pw });
    setBusy("");
    if (error) return toast("Couldn't change it. Try a stronger password.");
    setPw("");
    toast(hasPassword ? "Password changed" : "Password set");
  };

  const download = async () => {
    setBusy("dl");
    const out: Record<string, unknown> = { exported_at: new Date().toISOString(), account: { email: user.email, created_at: user.created_at } };
    for (const t of TABLES) {
      const col = t === "profiles" ? "id" : t === "follows" ? "follower_id" : t === "list_items" ? null : "user_id";
      const q = col ? sb.from(t).select("*").eq(col, user.id) : sb.from(t).select("*, lists!inner(user_id)").eq("lists.user_id", user.id);
      const { data } = await q.limit(10000);
      out[t] = data || [];
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "animelog-my-data.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    setBusy("");
  };

  const del = async () => {
    if (confirm !== "DELETE") return;
    setBusy("del");
    const { error } = await sb.rpc("delete_account");
    if (error) {
      setBusy("");
      return toast("Couldn't delete the account. Please contact us.");
    }
    await sb.auth.signOut({ scope: "local" }); // the login no longer exists, so only clear this browser
    router.replace("/?deleted=1");
    router.refresh();
  };

  return (
    <section className="acct">
      <h2>Account</h2>
      <dl>
        <dt>Email</dt><dd>{user.email}</dd>
        <dt>Signs in with</dt><dd>{via}</dd>
      </dl>

      <form onSubmit={setPassword}>
        <label htmlFor="npw">{hasPassword ? "Change password" : "Add a password"}</label>
        <div className="row">
          <input id="npw" type="password" autoComplete="new-password" minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="New password, 8+ characters" />
          <button className="btn" disabled={busy === "pw" || !pw}>{busy === "pw" ? "Saving…" : "Save"}</button>
        </div>
      </form>

      <div className="acts">
        <button className="btn" onClick={download} disabled={!!busy}><Icon name="download" /> {busy === "dl" ? "Preparing…" : "Download my data"}</button>
        <button className="btn" onClick={() => signOut().then(() => { router.replace("/"); router.refresh(); })}><Icon name="out" /> Sign out</button>
      </div>

      <div className="danger">
        <h3>Delete account</h3>
        <p>This permanently deletes your profile, ratings, reviews, lists, comments and follows. It can&apos;t be undone.</p>
        <label htmlFor="del">Type DELETE to confirm</label>
        <div className="row">
          <input id="del" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoCapitalize="characters" autoComplete="off" />
          <button className="btn bad" onClick={del} disabled={confirm !== "DELETE" || busy === "del"}>{busy === "del" ? "Deleting…" : "Delete forever"}</button>
        </div>
      </div>
    </section>
  );
}
