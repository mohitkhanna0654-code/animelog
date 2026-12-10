import type { Metadata } from "next";
import { Suspense } from "react";
import ListEditor from "./ListEditor";

export const metadata: Metadata = { title: "Edit list" };

export default function Page() {
  return (
    <Suspense>
      <ListEditor />
    </Suspense>
  );
}
