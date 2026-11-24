"use client";

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

/** Onde a pessoa está no preenchimento (regra 4: começo, meio e fim). Passos já feitos são clicáveis. */
export function FormStepper({
  steps,
  current,
  onGoTo,
}: {
  steps: string[];
  current: number;
  /** Só volta: avançar passa pela checagem do botão "Próximo". */
  onGoTo: (step: number) => void;
}) {
  return (
    <nav aria-label="Passos do preenchimento">
      <ol className="flex flex-wrap items-center gap-2">
        {steps.map((label, i) => {
          const step = i + 1;
          const done = step < current;
          const active = step === current;
          return (
            <li key={label} className="flex items-center gap-2">
              {i > 0 ? <span className="h-px w-5 bg-border sm:w-8" aria-hidden /> : null}
              <button
                type="button"
                disabled={!done}
                onClick={() => onGoTo(step)}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-sm outline-none transition-colors duration-150",
                  "focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default",
                  active && "bg-ink font-medium text-ink-foreground shadow-sm",
                  done && "text-foreground hover:bg-muted",
                  !active && !done && "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full text-xs tabular-nums",
                    active && "bg-ink-foreground text-ink",
                    done && "bg-success/15 text-success-foreground",
                    !active && !done && "border",
                  )}
                  aria-hidden
                >
                  {done ? <Check className="size-3.5" /> : step}
                </span>
                {label}
                {done ? <span className="sr-only">(feito, clique para voltar)</span> : null}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
