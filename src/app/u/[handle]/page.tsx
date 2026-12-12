import type { Metadata } from "next";
import { Suspense } from "react";
import Profile from "./Profile";

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const h = decodeURIComponent((await params).handle).toLowerCase();
  return {
    title: `@${h}`,
    description: `See @${h}'s anime diary on Animelog: ratings, reviews, favourites and lists.`,
    alternates: { canonical: `/u/${h}` },
  };
}

export default async function Page({ params }: Props) {
  const { handle } = await params;
  return (
    <Suspense>
      <Profile handle={decodeURIComponent(handle).toLowerCase()} />
    </Suspense>
  );
}
