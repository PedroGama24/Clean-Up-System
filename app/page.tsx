import { ClipboardCheck, LayoutDashboard, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { AuthShell } from "@/components/shell/auth-shell";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const features = [
  {
    icon: LayoutDashboard,
    title: "Painel das CTOs",
    description: "Vagas livres, caixas críticas e último clean up de cada caixa.",
  },
  {
    icon: ClipboardCheck,
    title: "Porta a porta",
    description: "Marque o status de cada porta numa CTO desenhada e cole o contrato.",
  },
  {
    icon: ShieldCheck,
    title: "Só para a equipe",
    description: "Cada conta é liberada pelo administrador antes do primeiro acesso.",
  },
] as const;

export default function Home() {
  return (
    <AuthShell
      wide
      title="Sistema CleanUp"
      subtitle="Cadastro e auditoria das caixas de fibra (CTOs) da Virtus Telecom."
    >
      <div className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
        <ul className="grid gap-4 sm:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => (
            <li key={title} className="space-y-1.5">
              <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary-text">
                <Icon className="size-4" aria-hidden />
              </span>
              <p className="font-medium text-sm">{title}</p>
              <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-col gap-2 border-t pt-5 sm:flex-row">
          <Link
            href="/login"
            className={cn(buttonVariants({ size: "lg" }), "h-10 justify-center rounded-full px-6")}
          >
            Entrar
          </Link>
          <Link
            href="/register"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "h-10 justify-center rounded-full px-6",
            )}
          >
            Pedir acesso
          </Link>
        </div>
      </div>
      <p className="mt-4 text-center text-muted-foreground text-xs">
        Administração do banco:{" "}
        <a
          href="https://supabase.com/dashboard"
          target="_blank"
          rel="noopener noreferrer"
          className="underline-offset-4 hover:text-foreground hover:underline"
        >
          Supabase
        </a>
      </p>
    </AuthShell>
  );
}
