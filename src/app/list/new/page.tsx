import type { Metadata } from "next";
import { Suspense } from "react";
import ListEditor from "./ListEditor";

export const metadata: Metadata = { title: "Edit list", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <ListEditor />
    </Suspense>
  );
}
