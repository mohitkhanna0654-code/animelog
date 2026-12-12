import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/site";

/* The contact email if one is set, otherwise the contact page. */
export default function ContactLink({ subject }: { subject?: string }) {
  if (!CONTACT_EMAIL) return <Link href="/contact">our contact page</Link>;
  const q = subject ? `?subject=${encodeURIComponent(subject)}` : "";
  return <a href={`mailto:${CONTACT_EMAIL}${q}`}>{CONTACT_EMAIL}</a>;
}
