"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { portStatusRequiresContract, type PortStatus } from "@/lib/constants/cto";
import {
  PORT_STATUS_CATALOG,
  portStatusEntry,
  statusHint,
  TONE_CLASS,
} from "@/lib/status/catalog";
import { cn } from "@/lib/utils";

export type PortaValue = {
  numero_porta: number;
  status: string;
  contrato?: string;
};

export type PortaErrors = ({ status?: { message?: string }; contrato?: { message?: string } } | undefined)[];

type PortasEditorProps = {
  portas: PortaValue[];
  errors?: PortaErrors;
  /** Aplica um status a várias portas (índices na lista). */
  onSetStatus: (indexes: number[], status: PortStatus) => void;
  onSetContrato: (index: number, value: string) => void;
  /** Só no Atualizar: como a porta estava no último clean up, para marcar o que mudou. */
  original?: PortaValue[];
};

/** Campos do passo 1 que a checagem de duplicidade usa (para saber se mudaram durante a checagem). */
export function dadosSnapshot(v: Record<string, unknown>) {
  const keys = [
    "cidade", "semIdentificacao", "identificacao_cto", "olt", "slot", "pon", "tecnologia",
    "possui_cordoaria", "hw_ct", "hw_cb", "hw_cd", "hw_bk", "area_caixa", "valor_caixa", "capacidade",
  ];
  return keys.map((k) => v[k] ?? null);
}

/** Mensagem do aviso quando as portas não passam na conferência, dizendo qual porta e o que fazer. */
export function portasProblemMessage(portas: PortaValue[]): string {
  const foraDaLista = portas.filter((p) => !isKnownPortStatus(p.status)).map((p) => p.numero_porta);
  if (foraDaLista.length > 0) {
    return `A porta ${foraDaLista.join(", ")} está com um status antigo, fora da lista. Escolha um status para ela.`;
  }
  const semContrato = portas
    .filter((p) => portStatusRequiresContract(p.status) && !(p.contrato ?? "").trim())
    .map((p) => p.numero_porta);
  if (semContrato.length > 0) {
    return `Falta o número do contrato na porta ${semContrato.join(", ")}.`;
  }
  return "Confira as portas antes de seguir.";
}

function isKnownPortStatus(status: string): boolean {
  return PORT_STATUS_CATALOG.some((e) => e.value === status);
}

function portaMudou(atual: PortaValue, antes: PortaValue | undefined, comparando: boolean): boolean {
  // Porta que não existia antes (caixa passou de 8 para 16) conta como mudança.
  if (!antes) return comparando;
  return (
    atual.status !== antes.status ||
    (atual.contrato ?? "").trim() !== (antes.contrato ?? "").trim()
  );
}

/**
 * A CTO desenhada (Estilo Virtus, 24/11/2026). Fluxo do BKO: clicar na porta → escolher o
 * status (clique ou tecla 1–5) → colar o contrato → Enter vai para a próxima porta.
 */
export function PortasEditor({
  portas,
  errors,
  onSetStatus,
  onSetContrato,
  original,
}: PortasEditorProps) {
  const [selected, setSelected] = useState<number[]>([0]);
  const portRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const contratoRefs = useRef<(HTMLInputElement | null)[]>([]);
  const pendingFocus = useRef<number | null>(null);

  const total = portas.length;
  // 8 por linha na tela larga (caixa de 8 fica numa linha só); 4 por linha no celular.
  const gridCols = 8;
  const gridRef = useRef<HTMLDivElement>(null);
  /** Quantas portas por linha aparecem de verdade (no celular a caixa de 16 mostra 4 por linha). */
  function colsNow(): number {
    const el = gridRef.current;
    if (!el) return gridCols;
    const n = getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean).length;
    return n > 0 ? n : gridCols;
  }
  const isDesktop = () => window.matchMedia("(min-width: 1024px)").matches;
  const conectadas = portas.filter((p) => !p.status.startsWith("Livre")).length;
  const livres = total - conectadas;
  const faltando = portas.filter(
    (p) => portStatusRequiresContract(p.status) && !(p.contrato ?? "").trim(),
  ).length;
  const mudaram = original ? portas.filter((p, i) => portaMudou(p, original[i], true)).length : 0;
  const comContrato = portas
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => portStatusRequiresContract(p.status));

  // Capacidade mudou: seleção não pode apontar para porta que não existe.
  useEffect(() => {
    setSelected((sel) => {
      const ok = sel.filter((i) => i < total);
      return ok.length > 0 ? ok : total > 0 ? [0] : [];
    });
  }, [total]);

  // Foco no campo de contrato só depois que ele aparece na tela.
  useEffect(() => {
    if (pendingFocus.current == null) return;
    const el = contratoRefs.current[pendingFocus.current];
    if (el) {
      // Tela larga: a lista está parada ao lado, não precisa rolar a página. Celular: leva até o campo.
      el.focus({ preventScroll: isDesktop() });
      el.select();
      pendingFocus.current = null;
    }
  });

  // A lista de contratos acompanha a porta escolhida na caixa.
  const unica = selected.length === 1 ? selected[0] : undefined;
  // Só na tela larga (lista parada ao lado) e só depois de a pessoa escolher: no celular rolaria a página.
  const firstSelection = useRef(true);
  useEffect(() => {
    if (firstSelection.current) {
      firstSelection.current = false;
      return;
    }
    if (unica === undefined || !window.matchMedia("(min-width: 1024px)").matches) return;
    const item = contratoRefs.current[unica]?.closest("li");
    const list = item?.parentElement;
    if (!item || !list) return;
    // Rola só a lista, nunca a página.
    const top = item.offsetTop - list.offsetTop;
    if (top < list.scrollTop || top + item.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTo({ top: top - 8 });
    }
  }, [unica]);

  function selectOnly(index: number, focus = true) {
    const i = Math.max(0, Math.min(total - 1, index));
    setSelected([i]);
    // Tela larga: a caixa já está à vista. Celular: rola de volta até a porta.
    if (focus) portRefs.current[i]?.focus({ preventScroll: isDesktop() });
  }

  function onPortClick(index: number, event: MouseEvent<HTMLButtonElement>) {
    if (event.ctrlKey || event.metaKey || event.shiftKey) {
      setSelected((sel) =>
        sel.includes(index) ? sel.filter((i) => i !== index) : [...sel, index].sort((a, b) => a - b),
      );
      return;
    }
    setSelected([index]);
  }

  function applyStatus(status: PortStatus) {
    if (selected.length === 0) return;
    onSetStatus(selected, status);
    // Uma porta só e o status pede contrato: já deixa o campo pronto para colar.
    if (selected.length === 1 && portStatusRequiresContract(status)) {
      pendingFocus.current = selected[0] ?? null;
    }
  }

  function onBoxKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const current = selected[selected.length - 1] ?? 0;
    const entry = PORT_STATUS_CATALOG.find((e) => e.key === event.key);
    if (entry) {
      event.preventDefault();
      applyStatus(entry.value);
      return;
    }
    const moves: Record<string, number> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: colsNow(),
      ArrowUp: -colsNow(),
    };
    const delta = moves[event.key];
    if (delta !== undefined) {
      event.preventDefault();
      selectOnly(current + delta);
      return;
    }
    if (event.key === "Enter") {
      // Enter na caixa nunca "clica" de novo na porta (desfaria uma seleção de várias).
      event.preventDefault();
      if (portStatusRequiresContract(portas[current]?.status ?? "")) {
        contratoRefs.current[current]?.focus({ preventScroll: isDesktop() });
      }
    }
  }

  function onContratoKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    // Próxima porta: volta para a caixa, pronta para escolher o status.
    if (index + 1 < total) selectOnly(index + 1);
    else portRefs.current[index]?.focus();
  }


  return (
    <div className="space-y-5">
      {/* Resumo: como a caixa está agora. */}
      <div className="flex flex-wrap items-center gap-2 text-sm" aria-live="polite">
        <span className="rounded-full bg-muted px-2.5 py-0.5 tabular-nums">
          {conectadas} {conectadas === 1 ? "conectada" : "conectadas"}
        </span>
        <span className="rounded-full bg-muted px-2.5 py-0.5 tabular-nums">
          {livres} {livres === 1 ? "livre" : "livres"}
        </span>
        {faltando > 0 ? (
          <span className={cn("rounded-full px-2.5 py-0.5 tabular-nums", TONE_CLASS.attention)}>
            {faltando} sem número de contrato
          </span>
        ) : null}
        {original ? (
          <span className={cn("rounded-full px-2.5 py-0.5 tabular-nums", TONE_CLASS.info)}>
            {mudaram === 0 ? "Nenhuma porta mudou ainda" : `${mudaram} ${mudaram === 1 ? "porta mudou" : "portas mudaram"}`}
          </span>
        ) : null}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {/* A caixa. */}
        <div className="space-y-3">
          <div
            role="group"
            aria-label={`CTO com ${total} portas. Use as setas para andar, 1 a 5 para escolher o status, Enter para o contrato.`}
            onKeyDown={onBoxKeyDown}
            className="rounded-[1.75rem] border-2 border-foreground/15 bg-muted/50 p-3 shadow-inner sm:p-4"
          >
            <div className="mb-3 flex items-center justify-between px-1 text-muted-foreground text-xs">
              <span>CTO · {total} portas</span>
              <span className="hidden sm:inline">Ctrl + clique seleciona várias</span>
            </div>
            <div
              ref={gridRef}
              className={cn("grid gap-2", "grid-cols-4 sm:grid-cols-8")}
            >
              {portas.map((p, i) => {
                const entry = portStatusEntry(p.status);
                const Icon = entry.icon;
                const isSel = selected.includes(i);
                const mudou = portaMudou(p, original?.[i], !!original);
                const foraDaLista = !isKnownPortStatus(p.status);
                const falta = portStatusRequiresContract(p.status) && !(p.contrato ?? "").trim();
                const contrato = (p.contrato ?? "").trim();
                return (
                  <button
                    key={p.numero_porta}
                    ref={(el) => {
                      portRefs.current[i] = el;
                    }}
                    type="button"
                    aria-pressed={isSel}
                    aria-label={`Porta ${p.numero_porta}: ${entry.label}${foraDaLista ? " (status fora da lista, escolha outro)" : ""}${contrato ? `, contrato ${contrato}` : ""}${falta ? ", falta o contrato" : ""}${mudou ? ", mudou" : ""}`}
                    title={`${entry.label}: ${statusHint(entry)}`}
                    tabIndex={i === (selected[selected.length - 1] ?? 0) ? 0 : -1}
                    onClick={(e) => onPortClick(i, e)}
                    className={cn(
                      "relative flex aspect-square min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl outline-none",
                      "transition-[transform,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none",
                      TONE_CLASS[entry.tone],
                      entry.tone === "none" && "bg-card",
                      foraDaLista && "ring-2 ring-destructive",
                      isSel && "ring-2 ring-primary ring-offset-2 ring-offset-muted",
                      "focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                    )}
                  >
                    <span className="font-semibold text-base tabular-nums leading-none">{p.numero_porta}</span>
                    <Icon className="size-3.5" aria-hidden />
                    {falta ? (
                      <span className="absolute top-1 right-1 size-2 rounded-full bg-warning" aria-hidden />
                    ) : null}
                    {mudou ? (
                      <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 rounded-full bg-primary px-1.5 font-medium text-[10px] text-primary-foreground leading-4">
                        mudou
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="rounded-2xl border bg-card p-3 shadow-sm">
            <p className="px-1 pb-2 font-medium text-sm">
              {selected.length === 0
                ? "Escolha uma porta na caixa"
                : selected.length === 1
                  ? `Status da porta ${portas[selected[0] ?? 0]?.numero_porta ?? ""}`
                  : `Status para ${selected.length} portas`}
            </p>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
              {PORT_STATUS_CATALOG.map((entry) => {
                const Icon = entry.icon;
                const ativo =
                  selected.length > 0 && selected.every((i) => portas[i]?.status === entry.value);
                return (
                  <button
                    key={entry.value}
                    type="button"
                    disabled={selected.length === 0}
                    aria-pressed={ativo}
                    title={statusHint(entry)}
                    onClick={() => applyStatus(entry.value)}
                    className={cn(
                      "flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-sm outline-none",
                      "transition-[transform,background-color] duration-150 active:scale-[0.98] motion-reduce:transition-none",
                      "hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                      ativo && "border-primary bg-primary/5",
                    )}
                  >
                    <span className={cn("inline-flex size-6 shrink-0 items-center justify-center rounded-full", TONE_CLASS[entry.tone])}>
                      <Icon className="size-3.5" aria-hidden />
                    </span>
                    <span className="flex-1">{entry.label}</span>
                    <kbd className="rounded border bg-muted px-1.5 font-mono text-[11px] text-muted-foreground">{entry.key}</kbd>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={() => setSelected(portas.map((_, i) => i))}>
              Selecionar todas
            </Button>
            {selected.length > 1 ? (
              <Button type="button" variant="ghost" size="sm" className="rounded-full" onClick={() => selectOnly(selected[0] ?? 0)}>
                Só uma porta
              </Button>
            ) : null}
          </div>
        </div>

        {/* Contratos: fica parado ao lado da caixa enquanto a página rola. */}
        <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-2xl border bg-card p-3 shadow-sm">
            <p className="px-1 font-medium text-sm">Contratos</p>
            <p className="px-1 pb-2 text-muted-foreground text-xs">
              Cole o número e aperte Enter para ir à próxima porta.
            </p>
            {comContrato.length === 0 ? (
              <p className="px-1 py-2 text-muted-foreground text-sm">
                Nenhuma porta pede contrato. “Com contrato”, “Livre · Cancelado” e “Livre · Mudança” pedem.
              </p>
            ) : (
              <ul className="max-h-[22rem] space-y-2 overflow-y-auto pr-1 lg:max-h-[calc(100svh-17rem)]">
                {comContrato.map(({ p, i }) => {
                  const entry = portStatusEntry(p.status);
                  const err = errors?.[i]?.contrato?.message;
                  const inputId = `porta-contrato-${p.numero_porta}`;
                  return (
                    <li
                      key={p.numero_porta}
                      className={cn("rounded-xl px-1 py-1", unica === i && "bg-primary/5")}
                    >
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <label htmlFor={inputId} className="font-medium text-sm">
                          Porta {p.numero_porta}
                        </label>
                        <StatusBadge entry={entry} />
                      </div>
                      <Input
                        id={inputId}
                        ref={(el) => {
                          contratoRefs.current[i] = el;
                        }}
                        value={p.contrato ?? ""}
                        placeholder="Nº do contrato"
                        autoComplete="off"
                        aria-invalid={!!err}
                        aria-describedby={err ? `${inputId}-erro` : undefined}
                        onFocus={() => setSelected([i])}
                        onChange={(e) => onSetContrato(i, e.target.value)}
                        onBlur={(e) => {
                          const t = e.target.value.trim();
                          if (t !== e.target.value) onSetContrato(i, t);
                        }}
                        onPaste={(e) => {
                          const text = e.clipboardData.getData("text").trim();
                          if (text) {
                            e.preventDefault();
                            onSetContrato(i, text);
                          }
                        }}
                        onKeyDown={(e) => onContratoKeyDown(i, e)}
                        className="h-8 tabular-nums"
                      />
                      {err ? (
                        <p id={`${inputId}-erro`} className="mt-1 text-destructive text-xs">
                          {err}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
