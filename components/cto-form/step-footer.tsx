"use client";

import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Barra fixa embaixo do formulário: em que passo estou e os botões Voltar / Próximo.
 * Sempre no mesmo lugar, em todos os passos (regra 1: consistência).
 */
export function StepFooter({
  step,
  total,
  label,
  onBack,
  onNext,
  nextLabel,
  submit,
  busy,
  busyLabel,
  hint,
}: {
  step: number;
  total: number;
  label: string;
  onBack?: () => void;
  onNext?: () => void;
  nextLabel: string;
  /** No último passo o botão principal envia o formulário. */
  submit?: boolean;
  busy?: boolean;
  busyLabel?: string;
  hint?: string;
}) {
  return (
    <div className="sticky bottom-3 z-10 mt-6 flex flex-col gap-2 rounded-2xl border bg-card/95 p-3 shadow-lg sm:flex-row sm:items-center sm:justify-between">
      <p className="px-1 text-muted-foreground text-sm">
        Passo {step} de {total} · <span className="text-foreground">{label}</span>
        {hint ? <span className="block text-xs sm:inline sm:before:content-['_·_']">{hint}</span> : null}
      </p>
      <div className="flex gap-2">
        {onBack ? (
          <Button type="button" variant="outline" className="h-9 flex-1 rounded-full px-4 sm:flex-none" onClick={onBack} disabled={busy}>
            <ArrowLeft aria-hidden />
            Voltar
          </Button>
        ) : null}
        <Button
          type={submit ? "submit" : "button"}
          className="h-9 flex-1 rounded-full px-5 sm:flex-none"
          onClick={submit ? undefined : onNext}
          disabled={busy}
        >
          {busy ? <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden /> : null}
          {busy ? (busyLabel ?? "Aguarde…") : nextLabel}
          {!busy && !submit ? <ArrowRight aria-hidden /> : null}
        </Button>
      </div>
    </div>
  );
}
