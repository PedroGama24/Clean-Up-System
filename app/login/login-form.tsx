"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

/** Erro do login em português simples, dizendo o que fazer (nada de texto do servidor em inglês). */
function loginErrorMessage(raw: string): string {
  const m = raw.toLowerCase();
  if (m.includes("invalid login credentials")) return "E-mail ou senha incorretos. Confira e tente de novo.";
  if (m.includes("email not confirmed")) return "Seu e-mail ainda não foi confirmado. Abra o link que chegou na sua caixa de entrada.";
  if (m.includes("rate limit") || m.includes("too many")) return "Muitas tentativas seguidas. Espere um minuto e tente de novo.";
  if (m.includes("fetch") || m.includes("network")) return "Sem conexão com o servidor. Confira a internet e tente de novo.";
  return "Não foi possível entrar agora. Tente de novo; se continuar, avise o administrador.";
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") ?? "/dashboard";
  const next =
    rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setErrorDetail(null);
    setPending(true);
    const supabase = createClient();
    const { error: signError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setPending(false);
    if (signError) {
      setError(loginErrorMessage(signError.message));
      // Senha errada não precisa de detalhe; os outros erros guardam o texto do servidor para o suporte.
      if (!signError.message.toLowerCase().includes("invalid login credentials")) {
        setErrorDetail(signError.message);
      }
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border bg-card p-5 shadow-sm sm:p-6"
    >
      {error ? (
        <div
          className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-destructive text-sm leading-snug"
          role="alert"
        >
          {error}
        {errorDetail ? (
            <details className="mt-1 text-xs opacity-80">
              <summary className="cursor-pointer select-none">Detalhe técnico</summary>
              <span className="break-words">{errorDetail}</span>
            </details>
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-col gap-2">
        <Label htmlFor="login-email">E-mail</Label>
        <Input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nome@empresa.com.br"
          className="h-10"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="login-password">Senha</Label>
        <Input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="h-10"
        />
      </div>
      <Button type="submit" disabled={pending} className="h-10 w-full rounded-full">
        {pending ? "Entrando…" : "Entrar"}
      </Button>
      <p className="border-t pt-4 text-center text-muted-foreground text-sm">
        Ainda não tem conta?{" "}
        <Link
          href="/register"
          className="font-medium text-primary-text underline-offset-4 hover:underline"
        >
          Pedir acesso
        </Link>
      </p>
    </form>
  );
}
