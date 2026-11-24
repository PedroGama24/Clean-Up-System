// Um catálogo para todo status que a equipe vê (Estilo Virtus, 24/11/2026).
// Cada status tem um nome, uma cor (tom), um ícone e uma frase dizendo o que significa e o que fazer.
// Só exibição: as regras continuam no banco e em lib/constants.
import { CircleCheck, TriangleAlert, type LucideIcon } from "lucide-react";

/** Sentido fixo em todas as telas: verde deu certo, âmbar precisa de alguém, vermelho falhou, cinza esperando. */
export type StatusTone = "waiting" | "success" | "attention" | "danger" | "progress" | "info" | "none";

export const TONE_CLASS: Record<StatusTone, string> = {
  waiting: "bg-muted text-foreground ring-1 ring-border",
  success: "bg-success/15 text-success-foreground ring-1 ring-success/30",
  attention: "bg-warning/25 text-warning-foreground ring-1 ring-warning/50",
  danger: "bg-destructive/10 text-destructive ring-1 ring-destructive/30",
  progress: "bg-sky-500/15 text-sky-800 ring-1 ring-sky-500/40 dark:text-sky-300",
  info: "bg-primary/10 text-primary-text ring-1 ring-primary/25",
  none: "border border-dashed border-border text-muted-foreground",
};

export type StatusEntry = {
  label: string;
  tone: StatusTone;
  icon: LucideIcon;
  /** O que significa, numa frase. */
  meaning: string;
  /** O que fazer, quando há algo a fazer. */
  todo?: string;
};

/** Texto da dica: o significado e, quando houver, o que fazer. */
export function statusHint(entry: StatusEntry): string {
  return entry.todo ? `${entry.meaning} ${entry.todo}` : entry.meaning;
}

/** Ocupação de uma CTO. "Crítica" usa a mesma regra do painel de sempre: 0 ou 1 vaga livre. */
export type OcupacaoKey = "critica" | "com_vagas";

export const OCUPACAO_STATUS: Record<OcupacaoKey, StatusEntry> = {
  critica: {
    label: "Crítica",
    tone: "attention",
    icon: TriangleAlert,
    meaning: "A caixa tem 0 ou 1 vaga livre.",
    todo: "Faça um clean up para liberar portas ou avise o técnico.",
  },
  com_vagas: {
    label: "Com vagas",
    tone: "success",
    icon: CircleCheck,
    meaning: "A caixa tem 2 ou mais vagas livres.",
  },
};

export function isCtoCritica(vagasAtuais: number): boolean {
  return vagasAtuais <= 1;
}

export function ocupacaoDe(vagasAtuais: number): StatusEntry {
  return OCUPACAO_STATUS[isCtoCritica(vagasAtuais) ? "critica" : "com_vagas"];
}
