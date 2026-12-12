import type { Metadata } from "next";
export const metadata: Metadata = { title: "Anime lists", description: "Ranked and themed anime lists made by the Animelog community.", alternates: { canonical: "/lists" } };
export default function L({ children }: { children: React.ReactNode }) { return children; }
