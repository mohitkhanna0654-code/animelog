"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";

type Auth = {
  configured: boolean;
  ready: boolean;
  user: User | null;
  profile: Profile | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<Auth>({
  configured: false, ready: false, user: null, profile: null, refresh: async () => {}, signOut: async () => {},
});

export const useAuth = () => useContext(Ctx);

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const sb = supabase();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ready, setReady] = useState(!sb);

  const load = useCallback(
    async (u: User | null) => {
      setUser(u);
      if (!sb || !u) {
        setProfile(null);
        setReady(true);
        return;
      }
      // Show the last known profile at once, then refresh it from the database.
      const key = `animelog:profile:${u.id}`;
      try {
        const cached = localStorage.getItem(key);
        if (cached) {
          setProfile(JSON.parse(cached) as Profile);
          setReady(true);
        }
      } catch {}
      const { data } = await sb.from("profiles").select("*").eq("id", u.id).maybeSingle();
      setProfile((data as Profile) || null);
      try {
        if (data) localStorage.setItem(key, JSON.stringify(data));
        else localStorage.removeItem(key);
      } catch {}
      setReady(true);
    },
    [sb],
  );

  useEffect(() => {
    if (!sb) return;
    // INITIAL_SESSION fires straight away from the saved login, so the page knows who you are
    // without a network round trip. The database still checks every request (row level security).
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      setTimeout(() => load(session?.user ?? null), 0); // never await Supabase inside this callback
    });
    return () => sub.subscription.unsubscribe();
  }, [sb, load]);

  const refresh = useCallback(async () => {
    await load(user);
  }, [load, user]);

  const signOut = useCallback(async () => {
    try {
      Object.keys(localStorage).filter((k) => k.startsWith("animelog:profile:")).forEach((k) => localStorage.removeItem(k));
    } catch {}
    await sb?.auth.signOut();
    setUser(null);
    setProfile(null);
  }, [sb]);

  return <Ctx.Provider value={{ configured: !!sb, ready, user, profile, refresh, signOut }}>{children}</Ctx.Provider>;
}
