import type { Metadata } from "next";
import { Suspense } from "react";
import Feed from "./Feed";

export const metadata: Metadata = { title: "Activity", description: "The latest anime ratings and reviews from the Animelog community.", alternates: { canonical: "/activity" } };

export default function Page() {
  return (
    <Suspense>
      <Feed />
    </Suspense>
  );
}
