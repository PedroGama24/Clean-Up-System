import { Suspense } from "react";

import { AuthShell } from "@/components/shell/auth-shell";

import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <AuthShell title="Entrar" subtitle="Use o e-mail e a senha da sua conta.">
      <Suspense
        fallback={<div className="h-64 w-full animate-pulse rounded-2xl bg-card shadow-sm motion-reduce:animate-none" />}
      >
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
