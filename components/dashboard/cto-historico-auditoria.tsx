import { History } from "lucide-react";

import type { HistoricoCtoItem } from "@/lib/cto/fetch-historico";
import { descreverAlteracoes } from "@/lib/cto/historico-alteracoes";
import { formatDateTimePtBr } from "@/lib/format";
import { cn } from "@/lib/utils";

function acaoLabel(acao: string): string {
  if (acao === "Criação") return "Criou";
  if (acao === "Atualização") return "Atualizou";
  return acao;
}

type CtoHistoricoAuditoriaProps = {
  items: HistoricoCtoItem[];
  errorMessage?: string | null;
  className?: string;
};

/** Linha do tempo de quem criou e atualizou a CTO (mais recente primeiro). */
export function CtoHistoricoAuditoria({
  items,
  errorMessage,
  className,
}: CtoHistoricoAuditoriaProps) {
  return (
    <details
      className={cn("group rounded-2xl border bg-card shadow-sm", className)}
    >
      <summary className="flex cursor-pointer select-none items-center gap-2 rounded-2xl px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <History className="size-4 text-muted-foreground" aria-hidden />
        <span className="font-medium text-sm">Histórico de auditoria</span>
        <span className="text-muted-foreground text-sm">
          {errorMessage ? "· não carregou" : `· ${items.length} ${items.length === 1 ? "registro" : "registros"}`}
        </span>
        <span className="ml-auto text-muted-foreground text-xs group-open:hidden">Mostrar</span>
        <span className="ml-auto hidden text-muted-foreground text-xs group-open:inline">Esconder</span>
      </summary>
      <div className="border-t px-4 py-3">
        {errorMessage ? (
          <p className="text-destructive text-sm" role="alert">
            Não foi possível carregar o histórico. Recarregue a página para tentar de novo.
            <span className="block text-muted-foreground text-xs">{errorMessage}</span>
          </p>
        ) : items.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Nenhum registro ainda. Cada clean up salvo aparece aqui.
          </p>
        ) : (
          <ol className="m-0 max-h-[min(24rem,60vh)] space-y-0 overflow-y-auto p-0">
            {items.map((h, i) => {
              const contrato = h.contrato?.trim();
              return (
                <li key={h.id} className="relative flex gap-3 pb-3 last:pb-0">
                  <span className="flex flex-col items-center" aria-hidden>
                    <span className={cn("mt-1.5 size-2 rounded-full", i === 0 ? "bg-primary" : "bg-border")} />
                    {i < items.length - 1 ? <span className="mt-1 w-px flex-1 bg-border" /> : null}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm">
                      <span className="font-medium">{h.bko_nome}</span> {acaoLabel(h.acao).toLowerCase()}
                      {contrato ? ` · contrato ${contrato}` : ""}
                    </span>
                    <span className="block text-muted-foreground text-xs tabular-nums">
                      {formatDateTimePtBr(h.created_at)}
                    </span>
                    {descreverAlteracoes(h.alteracoes).length > 0 ? (
                      <ul className="mt-1.5 space-y-0.5 rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs">
                        {descreverAlteracoes(h.alteracoes).map((linha) => (
                          <li key={linha} className="break-words">
                            {linha}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </details>
  );
}
