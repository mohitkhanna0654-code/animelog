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
      const { data } = await sb.from("profiles").select("*").eq("id", u.id).maybeSingle();
      setProfile((data as Profile) || null);
      setReady(true);
    },
    [sb],
  );

  useEffect(() => {
    if (!sb) return;
    sb.auth.getUser().then(({ data }) => load(data.user));
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => load(session?.user ?? null));
    return () => sub.subscription.unsubscribe();
  }, [sb, load]);

  const refresh = useCallback(async () => {
    await load(user);
  }, [load, user]);

  const signOut = useCallback(async () => {
    await sb?.auth.signOut();
    setUser(null);
    setProfile(null);
  }, [sb]);

  return <Ctx.Provider value={{ configured: !!sb, ready, user, profile, refresh, signOut }}>{children}</Ctx.Provider>;
}
