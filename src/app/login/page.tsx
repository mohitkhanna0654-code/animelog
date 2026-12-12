import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Sign in", description: "Sign in or create your free Animelog account.", robots: { index: false } };

export default function Login() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
