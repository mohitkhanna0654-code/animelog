"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { Mini, Profile } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import AccountBox from "@/components/AccountBox";
import AnimeSearch from "@/components/AnimeSearch";
import { PosterImg } from "@/components/Poster";
import { useToast } from "@/components/Toast";

export default function Settings() {
  const { user, profile, ready } = useAuth();
  if (!ready) return null;
  if (!user || !profile)
    return (
      <div className="wrap"><h1 className="pagehead">Settings</h1><p className="status"><Link href="/login?next=/settings"><b>Sign in</b></Link> to edit your profile.</p></div>
    );
  return (
    <>
      <Form key={profile.id} profile={profile} uid={user.id} />
      <div className="wrap" style={{ maxWidth: 720 }}><AccountBox user={user} /></div>
    </>
  );
}

function Form({ profile, uid }: { profile: Profile; uid: string }) {
  const sb = supabase();
  const { refresh } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [handle, setHandle] = useState(profile.handle);
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [favs, setFavs] = useState<Mini[]>(profile.favs || []);
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const h = handle.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(h)) return toast("Handle: 3–20 letters, numbers or _");
    setBusy(true);
    const { error } = await sb!.from("profiles").update({ handle: h, name: name.trim().slice(0, 60), bio: bio.trim().slice(0, 300), favs }).eq("id", uid);
    setBusy(false);
    if (error) return toast(error.code === "23505" ? "That handle is taken" : "Couldn't save");
    await refresh();
    toast("Profile saved");
    router.push(`/u/${h}`);
  };

  return (
    <div className="wrap" style={{ maxWidth: 720 }}>
      <h1 style={{ marginTop: 40, textTransform: "uppercase" }}>Settings</h1>
      <form onSubmit={save}>
        <label htmlFor="h">Handle</label>
        <input id="h" value={handle} onChange={(e) => setHandle(e.target.value)} maxLength={20} autoCapitalize="none" />
        <label htmlFor="n">Display name</label>
        <input id="n" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        <label htmlFor="b">Bio</label>
        <textarea id="b" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={300} style={{ minHeight: 80 }} />
        <label>Four favourites</label>
        <div className="grid g4" style={{ marginBottom: 12 }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i}>
              <div className="pc">{favs[i] ? <PosterImg title={favs[i].title} cover={favs[i].cover} /> : <div className="noimg">+</div>}</div>
              {favs[i] && <button type="button" className="btn ghost sm" onClick={() => setFavs(favs.filter((_, k) => k !== i))}>Remove</button>}
            </div>
          ))}
        </div>
        {favs.length < 4 && <AnimeSearch onPick={(a) => setFavs([...favs, a].slice(0, 4))} exclude={favs.map((f) => f.id)} placeholder="Add a favourite" />}
        <div style={{ marginTop: 24 }}><button className="btn go" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button></div>
      </form>
    </div>
  );
}
