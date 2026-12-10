"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/lib/supabase/client";

const G = (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);
const A = (
  <svg width="18" height="20" viewBox="0 0 814 1000" aria-hidden="true">
    <path fill="#fff" d="M788 341c-6 4-108 62-108 190 0 148 130 200 134 202-1 3-21 72-69 142-43 62-88 124-156 124s-86-40-165-40c-77 0-104 41-166 41s-106-57-156-127C45 791 0 668 0 551c0-188 122-288 243-288 64 0 117 42 157 42 38 0 98-45 171-45 28 0 128 3 194 99zM554 158c30-36 52-86 52-136 0-7-1-14-2-20-49 2-108 33-143 74-28 32-54 82-54 133 0 8 1 15 2 18 3 0 8 1 13 1 45 0 101-30 132-70z" />
  </svg>
);

export default function LoginForm() {
  const sb = supabase();
  const sp = useSearchParams();
  const rawNext = sp.get("next") || "/";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
  const err = sp.get("error");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState(err ? "That sign-in didn't work. Please try again." : "");

  const redirectTo = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  const oauth = async (provider: "google" | "apple") => {
    if (!sb) return;
    setBusy(provider);
    const { error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo: redirectTo() } });
    if (error) {
      setMsg(error.message);
      setBusy("");
    }
  };

  const magic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sb) return;
    setBusy("email");
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo() } });
    setBusy("");
    if (error) setMsg(error.message);
    else setSent(true);
  };

  return (
    <div className="wrap">
      <div className="login">
        <h1>Sign in</h1>
        <p className="serif" style={{ color: "var(--ink)", marginTop: 8 }}>One tap. No password to remember.</p>
        {!sb ? (
          <p className="status"><b>Sign-in isn&apos;t connected yet.</b> Add your Supabase keys (see README) and it will work.</p>
        ) : sent ? (
          <p className="status">Check <b>{email}</b> for a sign-in link. You can close this tab.</p>
        ) : (
          <>
            <div className="oauth">
              <button className="btn g" onClick={() => oauth("google")} disabled={!!busy}>{G} Continue with Google</button>
              <button className="btn a" onClick={() => oauth("apple")} disabled={!!busy}>{A} Continue with Apple</button>
            </div>
            <div className="or mono">or</div>
            <form onSubmit={magic}>
              <label htmlFor="em">Email</label>
              <input id="em" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
              <button className="btn go" style={{ width: "100%", marginTop: 12 }} disabled={!!busy}>{busy === "email" ? "Sending…" : "Email me a sign-in link"}</button>
            </form>
          </>
        )}
        {msg && <p className="mono" style={{ color: "var(--ac)", marginTop: 14, textTransform: "none" }}>{msg}</p>}
      </div>
    </div>
  );
}
