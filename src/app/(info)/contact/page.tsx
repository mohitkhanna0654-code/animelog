import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = { title: "Contact", description: "Get in touch with Animelog: support, privacy requests, reports and feedback.", alternates: { canonical: "/contact" } };

export default function Contact() {
  return (
    <>
      <h1>Contact</h1>
      <p className="lead">Questions, bug reports, privacy requests or a review that breaks the rules: we read everything.</p>
      {CONTACT_EMAIL ? (
        <p><a className="btn go" href={`mailto:${CONTACT_EMAIL}?subject=Animelog`}>Email {CONTACT_EMAIL}</a></p>
      ) : (
        <p className="status">The contact address hasn&apos;t been set up yet. Please check back soon.</p>
      )}
      <h2>Helpful to include</h2>
      <ul>
        <li><b>Bugs:</b> the page address, your device and browser, and what happened.</li>
        <li><b>Reporting content:</b> a link to the review, comment, list or profile and why it breaks the <Link href="/guidelines">guidelines</Link>.</li>
        <li><b>Privacy or account requests:</b> send them from the email on your account so we can confirm it&apos;s you. You can also download or delete your data yourself in <Link href="/settings">Settings</Link>.</li>
        <li><b>Copyright:</b> identify the work, where it appears on Animelog, and your contact details.</li>
      </ul>
    </>
  );
}
