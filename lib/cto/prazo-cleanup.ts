import { BRAZIL_TIMEZONE } from "@/lib/format";

/** Um clean up só pode ser refeito depois deste número de dias (pedido do Pedro, 30/11/2026). */
export const PRAZO_CLEANUP_DIAS = 30;

const ymdFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: BRAZIL_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const dataBrFmt = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** Dia do calendário em Brasília, como número de dias desde 1970 (para contar dias inteiros). */
function diaBrasilia(d: Date): number {
  const parts = ymdFmt.formatToParts(d);
  const pick = (type: "year" | "month" | "day") => Number(parts.find((p) => p.type === type)?.value);
  return Math.floor(Date.UTC(pick("year"), pick("month") - 1, pick("day")) / 86_400_000);
}

export type PrazoCleanup = {
  /** Dias de calendário (Brasília) entre o último clean up e hoje. */
  dias: number;
  /** Ainda dentro dos 30 dias: não deve ser refeito. */
  dentroDoPrazo: boolean;
  /** "26/11/2026": dia do último clean up. */
  feitoEm: string;
  /** "26/12/2026": primeiro dia em que pode ser refeito. */
  liberaEm: string;
  /** "Feito hoje", "Feito ontem", "Feito há 4 dias". */
  rotulo: string;
};

/** Situação do prazo a partir do `ultimo_cleanup` (data do último salvamento da CTO). */
export function prazoCleanup(
  ultimoCleanup: string | null | undefined,
  agora: Date = new Date(),
): PrazoCleanup | null {
  if (!ultimoCleanup) return null;
  const feito = new Date(ultimoCleanup);
  if (Number.isNaN(feito.getTime())) return null;
  const diaFeito = diaBrasilia(feito);
  const dias = Math.max(0, diaBrasilia(agora) - diaFeito);
  const rotulo = dias === 0 ? "Feito hoje" : dias === 1 ? "Feito ontem" : `Feito há ${dias} dias`;
  return {
    dias,
    dentroDoPrazo: dias < PRAZO_CLEANUP_DIAS,
    feitoEm: dataBrFmt.format(new Date(diaFeito * 86_400_000)),
    liberaEm: dataBrFmt.format(new Date((diaFeito + PRAZO_CLEANUP_DIAS) * 86_400_000)),
    rotulo,
  };
}

/** Linha de aviso que vai em cima da mensagem copiada. */
export function avisoPrazoLinha(p: PrazoCleanup): string {
  const quando = p.dias === 0 ? "hoje" : p.dias === 1 ? "ontem" : `há ${p.dias} dias`;
  return `⚠️ *Este clean up já foi feito ${quando} (em ${p.feitoEm}).* Ele só pode ser refeito a partir de ${p.liberaEm}.`;
}
