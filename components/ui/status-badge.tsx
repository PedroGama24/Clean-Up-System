import type { ReactNode } from "react";

import { statusHint, TONE_CLASS, type StatusEntry } from "@/lib/status/catalog";
import { cn } from "@/lib/utils";

/**
 * O selo de status do sistema: ícone + texto + cor vindos do catálogo, nunca só cor.
 * `children` troca o texto quando ele diz mais (ex.: "Crítica · 1 livre").
 */
export function StatusBadge({
  entry,
  children,
  title,
  className,
}: {
  entry: StatusEntry;
  children?: ReactNode;
  title?: string;
  className?: string;
}) {
  const Icon = entry.icon;
  return (
    <span
      title={title ?? `${entry.label}: ${statusHint(entry)}`}
      className={cn(
        "inline-flex max-w-full items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 font-medium text-xs",
        TONE_CLASS[entry.tone],
        className,
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden />
      <span className="min-w-0 truncate">{children ?? entry.label}</span>
    </span>
  );
}

/** Só o ícone do status, no seu tom, para cartões de contagem. */
export function StatusDot({ entry, className }: { entry: StatusEntry; className?: string }) {
  const Icon = entry.icon;
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-6 shrink-0 items-center justify-center rounded-full",
        TONE_CLASS[entry.tone],
        className,
      )}
    >
      <Icon className="size-3.5" />
    </span>
  );
}
