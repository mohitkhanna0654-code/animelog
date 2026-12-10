"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "./AuthProvider";
import Avatar from "./Avatar";

export default function Nav() {
  const { user, profile, ready, signOut } = useAuth();
  const path = usePathname();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const on = (p: string) => (path === p || path.startsWith(p + "/") ? "on" : "");

  return (
    <header className="nav">
      <div className="wrap">
        <Link href="/" className="logo" aria-label="Animelog home">
          <span>Animelog</span>
        </Link>
        <nav className="links" aria-label="Main">
          <Link href="/browse" className={on("/browse")}>Anime</Link>
          <Link href="/lists" className={on("/lists")}>Lists</Link>
          <Link href="/activity" className={on("/activity")}>Activity</Link>
        </nav>
        <form
          className="search"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            router.push(q.trim() ? `/browse?q=${encodeURIComponent(q.trim())}` : "/browse");
          }}
        >
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search anime" aria-label="Search anime" />
        </form>
        {!ready ? (
          <span className="navslot" />
        ) : user && profile ? (
          <div className="me">
            <button className="mebtn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu">
              <Avatar name={profile.name || profile.handle} url={profile.avatar_url} size={32} />
              <span className="mono">{profile.handle}</span>
            </button>
            {open && (
              <div className="menu" role="menu" onClick={() => setOpen(false)}>
                <Link role="menuitem" href={`/u/${profile.handle}`}>Profile</Link>
                <Link role="menuitem" href={`/u/${profile.handle}/diary`}>Diary</Link>
                <Link role="menuitem" href={`/u/${profile.handle}?tab=watchlist`}>Watchlist</Link>
                <Link role="menuitem" href="/list/new">New list</Link>
                <Link role="menuitem" href="/settings">Settings</Link>
                <button role="menuitem" onClick={() => signOut().then(() => router.refresh())}>Sign out</button>
              </div>
            )}
          </div>
        ) : (
          <Link href={`/login?next=${encodeURIComponent(path)}`} className="btn go sm">Sign in</Link>
        )}
      </div>
    </header>
  );
}
