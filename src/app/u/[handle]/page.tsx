import type { Metadata } from "next";
import { Suspense } from "react";
import Profile from "./Profile";

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `@${(await params).handle}` };
}

export default async function Page({ params }: Props) {
  const { handle } = await params;
  return (
    <Suspense>
      <Profile handle={decodeURIComponent(handle).toLowerCase()} />
    </Suspense>
  );
}
