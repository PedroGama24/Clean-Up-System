import { RotateCcw } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Erro de carregamento em palavras simples (Estilo Virtus): o que falhou, o que fazer, e o texto
 * técnico do servidor recolhido para quem precisar avisar o suporte.
 */
export function ErrorNotice({
  title,
  detail,
  retryHref,
}: {
  title: string;
  detail?: string | null;
  /** Endereço para tentar de novo (normalmente a própria página). */
  retryHref?: string;
}) {
  return (
    <div
      className="rounded-2xl border border-destructive/30 bg-card px-4 py-4 shadow-sm"
      role="alert"
    >
      <p className="font-medium text-destructive text-sm">{title}</p>
      <p className="mt-1 text-muted-foreground text-sm">
        Confira a internet e tente de novo. Se continuar, avise o administrador com o detalhe abaixo.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {retryHref ? (
          <Link
            href={retryHref}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            <RotateCcw aria-hidden />
            Tentar de novo
          </Link>
        ) : null}
        {detail ? (
          <details className="text-muted-foreground text-xs">
            <summary className="cursor-pointer select-none">Detalhe técnico</summary>
            <p className="mt-1 break-words">{detail}</p>
          </details>
        ) : null}
      </div>
    </div>
  );
}
