"use client";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase/client";

/* The reset email lands here (signed in for this one purpose) to choose a new password. */
export default function ResetPassword() {
  const sb = supabase();
  const { user, ready } = useAuth();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.length < 8) return setMsg("Use at least 8 characters.");
    if (pw !== pw2) return setMsg("The two passwords don't match.");
    setBusy(true);
    const { error } = await sb!.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setMsg(/same|different/i.test(error.message) ? "Pick a password you haven't used here before." : "Couldn't save. Pick a stronger password and try again.");
    setDone(true);
  };

  return (
    <div className="wrap">
      <div className="login">
        <h1>New password</h1>
        {!ready ? null : done ? (
          <><p className="status" role="status">Password changed. You&apos;re signed in.</p><Link className="btn go wide" href="/">Go to Animelog</Link></>
        ) : !user ? (
          <><p className="status">This reset link has expired or was opened on another device.</p><Link className="btn go wide" href="/login">Request a new link</Link></>
        ) : (
          <form onSubmit={save}>
            <label htmlFor="p1">New password</label>
            <input id="p1" type="password" autoComplete="new-password" minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} placeholder="At least 8 characters" />
            <label htmlFor="p2">Type it again</label>
            <input id="p2" type="password" autoComplete="new-password" minLength={8} required value={pw2} onChange={(e) => setPw2(e.target.value)} />
            <button className="btn go wide" disabled={busy}>{busy ? "Saving…" : "Save password"}</button>
          </form>
        )}
        {msg && <p className="err" role="alert">{msg}</p>}
      </div>
    </div>
  );
}
