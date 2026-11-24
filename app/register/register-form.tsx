"use client";

import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

const PENDING_MESSAGE =
  "Sua conta foi criada e está aguardando aprovação do Administrador de TI para ser liberada.";

/** Erro do cadastro em português simples, dizendo o que fazer. */
function registerErrorMessage(raw: string): string {
  const m = raw.toLowerCase();
  if (m.includes("already registered") || m.includes("already exists")) {
    return "Este e-mail já tem conta. Entre com ele ou peça ao administrador para trocar a senha.";
  }
  if (m.includes("sending confirmation") || m.includes("confirmation email")) {
    return "A conta pode ter sido criada, mas o e-mail de confirmação não saiu. Não cadastre de novo: avise o administrador.";
  }
  if (m.includes("signups not allowed") || m.includes("not authorized")) {
    return "O cadastro está fechado para este e-mail. Peça ao administrador para liberar.";
  }
  if (m.includes("password")) return "A senha não foi aceita pelas regras do sistema. Veja o detalhe técnico abaixo e tente outra.";
  if (m.includes("invalid") && m.includes("email")) return "Este e-mail não parece válido. Confira e tente de novo.";
  if (m.includes("rate limit") || m.includes("too many")) return "Muitas tentativas seguidas. Espere um minuto e tente de novo.";
  return "Não foi possível criar a conta agora. Tente de novo; se continuar, avise o administrador.";
}

export function RegisterForm() {
  const [nomeCompleto, setNomeCompleto] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [registered, setRegistered] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setErrorDetail(null);
    if (password !== confirm) {
      setError("As senhas não coincidem.");
      return;
    }
    if (password.length < 6) {
      setError("A senha deve ter pelo menos 6 caracteres.");
      return;
    }
    const nome = nomeCompleto.trim();
    if (nome.length < 3) {
      setError("Informe o nome completo (mínimo 3 caracteres).");
      return;
    }
    setPending(true);
    const supabase = createClient();
    const origin =
      typeof window !== "undefined" ? window.location.origin : undefined;
    const { error: signError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        ...(origin ? { emailRedirectTo: `${origin}/login` } : {}),
        data: { nome_completo: nome },
      },
    });
    setPending(false);
    if (signError) {
      setError(registerErrorMessage(signError.message));
      setErrorDetail(signError.message);
      return;
    }
    setRegistered(true);
  }

  if (registered) {
    return (
      <div className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6" role="status">
        <div className="flex gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success/15 text-success-foreground">
            <CircleCheck className="size-4" aria-hidden />
          </span>
          <div className="space-y-1">
            <p className="font-medium text-sm">Pedido enviado</p>
            <p className="text-muted-foreground text-sm leading-relaxed">{PENDING_MESSAGE}</p>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Se chegar um e-mail de confirmação, abra o link antes de entrar.
            </p>
          </div>
        </div>
        <Link
          href="/login"
          className={cn(buttonVariants({ variant: "default" }), "mt-5 h-10 w-full justify-center rounded-full")}
        >
          Ir para o login
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm sm:p-6"
    >
      {error ? (
        <div
          className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-destructive text-sm"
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
        <Label htmlFor="register-nome">Nome completo</Label>
        <Input
          id="register-nome"
          name="nomeCompleto"
          type="text"
          autoComplete="name"
          required
          value={nomeCompleto}
          onChange={(e) => setNomeCompleto(e.target.value)}
          placeholder="Nome e sobrenome"
          aria-describedby="register-nome-hint"
          className="h-10"
        />
        <p id="register-nome-hint" className="text-muted-foreground text-xs">É o nome que aparece no histórico das CTOs.</p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="register-email">E-mail</Label>
        <Input
          id="register-email"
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
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="register-password">Senha</Label>
          <Input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            aria-describedby="register-password-hint"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-10"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="register-confirm">Repita a senha</Label>
          <Input
            id="register-confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="h-10"
          />
        </div>
      </div>
      <p id="register-password-hint" className="-mt-2 text-muted-foreground text-xs">
        Pelo menos 6 caracteres.
      </p>
      <Button type="submit" disabled={pending} className="h-10 w-full rounded-full">
        {pending ? "Enviando…" : "Pedir acesso"}
      </Button>
      <p className="border-t pt-4 text-center text-muted-foreground text-sm">
        Já tem conta?{" "}
        <Link href="/login" className="font-medium text-primary-text underline-offset-4 hover:underline">
          Entrar
        </Link>
      </p>
    </form>
  );
}
