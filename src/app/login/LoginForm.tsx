"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { safeNext } from "@/lib/safe";
import { supabase } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";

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

// Google and Apple buttons only show once that sign-in is switched on in Supabase,
// so nobody lands on an "Unsupported provider" error page.
type Providers = { google: boolean; apple: boolean };

type Mode = "signin" | "signup" | "forgot" | "magic";

// Supabase error codes → plain words.
function friendly(e: { message: string; code?: string }) {
  const c = e.code || "";
  if (c === "invalid_credentials" || /invalid login/i.test(e.message)) return "Wrong email or password.";
  if (c === "email_not_confirmed") return "Please confirm your email first: check your inbox for our link.";
  if (c === "user_already_exists" || /already registered/i.test(e.message)) return "There's already an account with that email. Sign in instead.";
  if (c === "weak_password" || /password/i.test(e.message)) return "Pick a stronger password: at least 8 characters, not a common one.";
  if (c === "over_email_send_rate_limit" || c === "over_request_rate_limit" || /rate limit/i.test(e.message)) return "Too many tries. Wait a minute and try again.";
  return "Something went wrong. Please try again.";
}

export default function LoginForm({ start = "signin" }: { start?: Mode }) {
  const sb = supabase();
  const sp = useSearchParams();
  const router = useRouter();
  const next = safeNext(sp.get("next"));
  const [mode, setMode] = useState<Mode>(sp.get("mode") === "signup" ? "signup" : start);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [sent, setSent] = useState("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState(sp.get("error") ? "That link didn't work or has expired. Please try again." : "");

  const [prov, setProv] = useState<Providers>({ google: false, apple: false });
  useEffect(() => {
    if (!sb) return;
    let live = true;
    fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => live && d?.external && setProv({ google: !!d.external.google, apple: !!d.external.apple }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [sb]);

  const back = (to = next) => `${window.location.origin}/auth/callback?next=${encodeURIComponent(to)}`;
  const go = (m: Mode) => { setMode(m); setMsg(""); setSent(""); };

  const oauth = async (provider: "google" | "apple") => {
    if (!sb) return;
    setBusy(provider);
    const { error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo: back() } });
    if (error) { setMsg(friendly(error)); setBusy(""); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sb || busy) return;
    setMsg("");
    setBusy("email");
    const mail = email.trim();
    if (mode === "signin") {
      const { error } = await sb.auth.signInWithPassword({ email: mail, password: pw });
      if (error) { setMsg(friendly(error)); setBusy(""); return; }
      router.replace(next);
      router.refresh(); // server pages pick up the new session
      return;
    }
    if (mode === "signup") {
      if (pw.length < 8) { setMsg("Use at least 8 characters for your password."); setBusy(""); return; }
      const { data, error } = await sb.auth.signUp({ email: mail, password: pw, options: { emailRedirectTo: back("/welcome") } });
      setBusy("");
      if (error) return setMsg(friendly(error));
      if (data.session) return router.replace("/welcome"); // email confirmation switched off
      // Supabase hides whether an address is taken; an existing account gets no new identity.
      if (data.user && data.user.identities?.length === 0) return setMsg("There's already an account with that email. Sign in instead.");
      return setSent(`We sent a confirmation link to ${mail}. Open it on this device to finish creating your account.`);
    }
    if (mode === "forgot") {
      const { error } = await sb.auth.resetPasswordForEmail(mail, { redirectTo: back("/reset-password") });
      setBusy("");
      if (error) return setMsg(friendly(error));
      return setSent(`If ${mail} has an account, a reset link is on its way.`);
    }
    const { error } = await sb.auth.signInWithOtp({ email: mail, options: { emailRedirectTo: back(), shouldCreateUser: false } });
    setBusy("");
    if (error) return setMsg(/signups not allowed|not found/i.test(error.message) ? "No account with that email yet. Create one instead." : friendly(error));
    setSent(`Check ${mail} for a sign-in link. Open it on this device.`);
  };

  const title = { signin: "Welcome back", signup: "Create your account", forgot: "Reset your password", magic: "Sign in with a link" }[mode];

  return (
    <div className="wrap">
      <div className="login">
        {(mode === "signin" || mode === "signup") && (
          <div className="seg" role="tablist" aria-label="Account">
            <button role="tab" aria-selected={mode === "signin"} className={mode === "signin" ? "on" : ""} onClick={() => go("signin")}>Sign in</button>
            <button role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "on" : ""} onClick={() => go("signup")}>Create account</button>
          </div>
        )}
        <h1>{title}</h1>
        {mode === "signup" && <p className="sub">Log what you watch, rate it, review it and share it. Free, no ads.</p>}
        {mode === "forgot" && <p className="sub">Enter your email and we&apos;ll send you a link to choose a new password.</p>}
        {mode === "magic" && <p className="sub">No password needed: we&apos;ll email you a one-time link.</p>}

        {!sb ? (
          <p className="status"><b>Accounts aren&apos;t switched on yet.</b> Please check back soon.</p>
        ) : sent ? (
          <>
            <p className="status" role="status">{sent}</p>
            <button className="linkbtn" onClick={() => go("signin")}>Back to sign in</button>
          </>
        ) : (
          <>
            {(mode === "signin" || mode === "signup") && (prov.google || prov.apple) && (
              <>
                <div className="oauth">
                  {prov.google && <button className="btn g" onClick={() => oauth("google")} disabled={!!busy}>{G} Continue with Google</button>}
                  {prov.apple && <button className="btn a" onClick={() => oauth("apple")} disabled={!!busy}>{A} Continue with Apple</button>}
                </div>
                <div className="or mono">or with email</div>
              </>
            )}
            <form onSubmit={submit} noValidate={false}>
              <label htmlFor="em">Email</label>
              <input id="em" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} />
              {(mode === "signin" || mode === "signup") && (
                <>
                  <div className="pwrow">
                    <label htmlFor="pw">Password</label>
                    {mode === "signin" && <button type="button" className="linkbtn" onClick={() => go("forgot")}>Forgot password?</button>}
                  </div>
                  <div className="pwbox">
                    <input id="pw" type={show ? "text" : "password"} required minLength={mode === "signup" ? 8 : 1} value={pw} onChange={(e) => setPw(e.target.value)}
                      autoComplete={mode === "signup" ? "new-password" : "current-password"} placeholder={mode === "signup" ? "At least 8 characters" : ""} />
                    <button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? "Hide" : "Show"}</button>
                  </div>
                </>
              )}
              <button className="btn go wide" disabled={!!busy}>
                {busy === "email" ? "Please wait…" : { signin: "Sign in", signup: "Create account", forgot: "Send reset link", magic: "Email me a link" }[mode]}
              </button>
            </form>
            {mode === "signup" && (
              <p className="fine">By creating an account you agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy policy</Link>. You must be 13 or older.</p>
            )}
            {mode === "signin" && <button className="linkbtn center" onClick={() => go("magic")}>Email me a sign-in link instead</button>}
            {(mode === "forgot" || mode === "magic") && <button className="linkbtn center" onClick={() => go("signin")}>Back to sign in</button>}
          </>
        )}
        {msg && <p className="err" role="alert">{msg}</p>}
      </div>
    </div>
  );
}
