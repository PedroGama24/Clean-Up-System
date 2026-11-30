// Um catálogo para todo status que a equipe vê (Estilo Virtus, 24/11/2026).
// Cada status tem um nome, uma cor (tom), um ícone e uma frase dizendo o que significa e o que fazer.
// Só exibição: as regras continuam no banco e em lib/constants.
import {
  Ban,
  Circle,
  CircleCheck,
  Hourglass,
  MapPinned,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import { PORT_STATUS, type PortStatus } from "@/lib/constants/cto";

/** Sentido fixo em todas as telas: verde deu certo, âmbar precisa de alguém, vermelho falhou, cinza esperando. */
export type StatusTone =
  | "waiting"
  | "success"
  | "attention"
  | "danger"
  | "progress"
  | "info"
  | "cancelled"
  | "moved"
  | "none";

export const TONE_CLASS: Record<StatusTone, string> = {
  waiting: "bg-muted text-foreground ring-1 ring-border",
  success: "bg-success/15 text-success-foreground ring-1 ring-success/30",
  attention: "bg-warning/25 text-warning-foreground ring-1 ring-warning/50",
  danger: "bg-destructive/10 text-destructive ring-1 ring-destructive/30",
  progress: "bg-sky-500/15 text-sky-800 ring-1 ring-sky-500/40 dark:text-sky-300",
  info: "bg-primary/10 text-primary-text ring-1 ring-primary/25",
  /** Porta liberada por cancelamento (pedido do Pedro, 24/11: cada "Livre" com cor própria). */
  cancelled: "bg-rose-500/15 text-rose-800 ring-1 ring-rose-500/45 dark:text-rose-300",
  /** Porta liberada por mudança de endereço. */
  moved: "bg-sky-500/15 text-sky-800 ring-1 ring-sky-500/45 dark:text-sky-300",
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

/**
 * Status de cada porta da CTO. O texto gravado no banco continua o de `PORT_STATUS`;
 * aqui fica só como ele aparece na tela (nome curto, cor, ícone, explicação) e a tecla de atalho.
 */
export type PortStatusEntry = StatusEntry & { value: PortStatus; key: string };

export const PORT_STATUS_CATALOG: PortStatusEntry[] = [
  {
    value: PORT_STATUS.COM_CONTRATO,
    key: "1",
    label: "Com contrato",
    tone: "success",
    icon: CircleCheck,
    meaning: "Cliente ligado nesta porta, com contrato.",
    todo: "Cole o número do contrato.",
  },
  {
    value: PORT_STATUS.SEM_CONTRATO,
    key: "2",
    label: "Sem contrato",
    tone: "attention",
    icon: TriangleAlert,
    meaning: "Tem algo ligado nesta porta, mas sem contrato no sistema.",
  },
  {
    value: PORT_STATUS.LIVRE_CANCELADO,
    key: "3",
    label: "Livre · Cancelado",
    tone: "cancelled",
    icon: Ban,
    meaning: "Porta liberada porque o contrato foi cancelado. Conta como vaga livre.",
    todo: "Cole o número do contrato cancelado.",
  },
  {
    value: PORT_STATUS.LIVRE_MUDANCA_ENDERECO,
    key: "4",
    label: "Livre · Mudança",
    tone: "moved",
    icon: MapPinned,
    meaning: "Porta liberada porque o cliente mudou de endereço. Conta como vaga livre.",
    todo: "Cole o número do contrato que mudou.",
  },
  {
    value: PORT_STATUS.LIVRE_SEM_QUEDA,
    key: "5",
    label: "Livre · Sem queda",
    tone: "none",
    icon: Circle,
    meaning: "Porta livre, sem cliente ligado. Conta como vaga livre.",
  },
];

const PORT_STATUS_BY_VALUE = new Map(PORT_STATUS_CATALOG.map((e) => [e.value as string, e]));

/** Entrada do catálogo para o texto gravado; status desconhecido aparece como ele veio, em cinza. */
export function portStatusEntry(status: string): PortStatusEntry {
  return (
    PORT_STATUS_BY_VALUE.get(status) ?? {
      value: status as PortStatus,
      key: "",
      label: status,
      tone: "waiting",
      icon: Circle,
      meaning: "Status fora da lista.",
    }
  );
}

/** Clean up feito há menos de 30 dias: ainda não pode ser refeito (azul = em andamento). */
export const PRAZO_STATUS: StatusEntry = {
  label: "Dentro do prazo",
  tone: "progress",
  icon: Hourglass,
  meaning: "O clean up desta caixa foi feito há menos de 30 dias e ainda não pode ser refeito.",
  todo: "Copie o aviso e mande para quem pediu.",
};
