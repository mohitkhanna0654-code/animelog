"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "./AuthProvider";

/* Sends brand-new accounts to /welcome once, to pick a handle. Legal pages stay reachable. */
const FREE = ["/welcome", "/auth", "/reset-password", "/privacy", "/terms", "/about", "/contact", "/guidelines"];

export default function Onboard() {
  const { profile } = useAuth();
  const path = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (profile && profile.onboarded === false && !FREE.some((p) => path.startsWith(p)))
      router.replace(`/welcome?next=${encodeURIComponent(path)}`);
  }, [profile, path, router]);
  return null;
}
