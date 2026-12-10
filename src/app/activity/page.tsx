import type { Metadata } from "next";
import { Suspense } from "react";
import Feed from "./Feed";

export const metadata: Metadata = { title: "Activity" };

export default function Page() {
  return (
    <Suspense>
      <Feed />
    </Suspense>
  );
}
