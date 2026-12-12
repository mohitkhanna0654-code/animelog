import Link from "next/link";

/* Shared frame for About, Privacy, Terms, Guidelines and Contact. */
export default function InfoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="wrap infopage">
      <nav className="info-nav mono" aria-label="About Animelog">
        <Link href="/about">About</Link>
        <Link href="/guidelines">Guidelines</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/contact">Contact</Link>
      </nav>
      <article className="prose">{children}</article>
    </div>
  );
}
