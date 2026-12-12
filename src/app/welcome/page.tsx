"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import AnimeSearch from "@/components/AnimeSearch";
import { useAuth } from "@/components/AuthProvider";
import { PosterImg } from "@/components/Poster";
import { safeNext } from "@/lib/safe";
import { supabase } from "@/lib/supabase/client";
import type { Mini, Profile } from "@/lib/types";

/* First sign-in: pick a handle and a display name, optionally four favourites. */
export default function Welcome() {
  return <Suspense><Gate /></Suspense>;
}

function Gate() {
  const { user, profile, ready, configured } = useAuth();
  if (!ready) return null;
  if (!configured || !user) return <div className="wrap"><div className="login"><h1>Welcome</h1><p className="status"><Link href="/login?next=/welcome"><b>Sign in</b></Link> first.</p></div></div>;
  if (!profile) return <div className="wrap"><div className="login"><h1>Almost there</h1><p className="status">Setting up your profile… refresh in a moment.</p></div></div>;
  return <Setup key={profile.id} profile={profile} />;
}

function Setup({ profile }: { profile: Profile }) {
  const sb = supabase();
  const { refresh } = useAuth();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [handle, setHandle] = useState(profile.handle);
  const [name, setName] = useState(profile.name === profile.handle ? "" : profile.name);
  const [favs, setFavs] = useState<Mini[]>(profile.favs || []);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const h = handle.trim().toLowerCase();
  const okHandle = /^[a-z0-9_]{3,20}$/.test(h);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!okHandle) return setMsg("Handle: 3–20 letters, numbers or underscores.");
    setBusy(true);
    setMsg("");
    const { error } = await sb!.from("profiles").update({ handle: h, name: (name.trim() || h).slice(0, 60), favs, onboarded: true }).eq("id", profile.id);
    setBusy(false);
    if (error) return setMsg(error.code === "23505" ? "That handle is taken. Try another." : "Couldn't save. Please try again.");
    await refresh();
    router.replace(next === "/" || next.startsWith("/welcome") ? `/u/${h}` : next);
  };

  return (
    <div className="wrap">
      <form className="login wide-card" onSubmit={save}>
        <div className="mono step">Step 1 of 1 · Your profile</div>
        <h1>Welcome to Animelog</h1>
        <p className="sub">Choose how people find you. You can change all of this later in Settings.</p>
        <label htmlFor="wh">Handle</label>
        <div className="handle"><span>@</span><input id="wh" value={handle} onChange={(e) => setHandle(e.target.value.toLowerCase())} maxLength={20} autoCapitalize="none" autoComplete="username" spellCheck={false} aria-describedby="whh" /></div>
        <p id="whh" className="hint">{okHandle ? `Your profile: /u/${h}` : "3–20 letters, numbers or underscores"}</p>
        <label htmlFor="wn">Display name</label>
        <input id="wn" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="What should we call you?" autoComplete="nickname" />
        <label>Four favourites <span className="opt">(optional)</span></label>
        <div className="grid g4 favpick">
          {[0, 1, 2, 3].map((i) => (
            <div key={i}>
              <div className="pc">{favs[i] ? <PosterImg title={favs[i].title} cover={favs[i].cover} /> : <div className="noimg">+</div>}</div>
              {favs[i] && <button type="button" className="linkbtn" onClick={() => setFavs(favs.filter((_, k) => k !== i))}>Remove</button>}
            </div>
          ))}
        </div>
        {favs.length < 4 && <AnimeSearch onPick={(a) => setFavs([...favs, a].slice(0, 4))} exclude={favs.map((f) => f.id)} placeholder="Search for an anime you love" />}
        <button className="btn go wide" disabled={busy}>{busy ? "Saving…" : "Start logging"}</button>
        {msg && <p className="err" role="alert">{msg}</p>}
      </form>
    </div>
  );
}
