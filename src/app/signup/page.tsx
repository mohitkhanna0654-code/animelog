import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "../login/LoginForm";

export const metadata: Metadata = { title: "Create account", description: "Create your free Animelog account: log, rate and review anime.", alternates: { canonical: "/signup" } };

export default function Signup() {
  return (
    <Suspense>
      <LoginForm start="signup" />
    </Suspense>
  );
}
