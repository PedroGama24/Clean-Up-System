/** O que mudou numa atualização, guardado em `historico_cto.alteracoes` (só para consulta da equipe). */
export type HistoricoAlteracoes = {
  contrato?: { de: string; para: string };
  tecnico?: { de: string; para: string };
  rua?: { de: string; para: string };
  capacidade?: { de: number; para: number };
  /** Números das portas cujo status ou contrato mudou. */
  portas?: number[];
};

import { portStatusRequiresContract } from "@/lib/constants/cto";

type PortaLite = { numero_porta: number; status: string; contrato?: string | null };

/** Contrato que vale para a porta: só conta nos status que pedem contrato (igual ao que é gravado). */
function contratoValido(p: PortaLite): string {
  return portStatusRequiresContract(p.status) ? (p.contrato ?? "").trim() : "";
}

export function calcularAlteracoes(
  /** `portas: null` quando não deu para ler as portas de antes: aí não se registra quais mudaram. */
  antes: { contrato: string; tecnico: string; rua?: string; capacidade: number; portas: PortaLite[] | null },
  depois: { contrato: string; tecnico: string; rua?: string; capacidade: number; portas: PortaLite[] },
): HistoricoAlteracoes | null {
  const alt: HistoricoAlteracoes = {};
  const c0 = antes.contrato.trim();
  const c1 = depois.contrato.trim();
  if (c0 !== c1) alt.contrato = { de: c0, para: c1 };
  const t0 = antes.tecnico.trim();
  const t1 = depois.tecnico.trim();
  if (t0 !== t1) alt.tecnico = { de: t0, para: t1 };
  if (antes.rua !== undefined && depois.rua !== undefined) {
    const r0 = antes.rua.trim();
    const r1 = depois.rua.trim();
    if (r0 !== r1) alt.rua = { de: r0, para: r1 };
  }
  if (antes.capacidade !== depois.capacidade) {
    alt.capacidade = { de: antes.capacidade, para: depois.capacidade };
  }
  if (antes.portas === null) return Object.keys(alt).length > 0 ? alt : null;
  const porNumero = new Map(antes.portas.map((p) => [p.numero_porta, p]));
  const portas = depois.portas
    .filter((p) => {
      const a = porNumero.get(p.numero_porta);
      // Porta que não existia (8 -> 16) só conta se não for a padrão "Livre - Sem Queda" vazia.
      if (!a) return !(p.status.startsWith("Livre - Sem") && !contratoValido(p));
      return a.status !== p.status || contratoValido(a) !== contratoValido(p);
    })
    .map((p) => p.numero_porta)
    .sort((x, y) => x - y);
  if (portas.length > 0) alt.portas = portas;
  return Object.keys(alt).length > 0 ? alt : null;
}

/** Frases curtas para mostrar no histórico e no "Conferir e salvar". */
export function descreverAlteracoes(alt: HistoricoAlteracoes | null | undefined): string[] {
  if (!alt) return [];
  const linhas: string[] = [];
  if (alt.contrato) linhas.push(`Contrato: ${alt.contrato.de || "—"} → ${alt.contrato.para || "—"}`);
  if (alt.tecnico) linhas.push(`Técnico: ${alt.tecnico.de || "—"} → ${alt.tecnico.para || "—"}`);
  if (alt.rua) linhas.push(`Rua: ${alt.rua.de || "—"} → ${alt.rua.para || "—"}`);
  if (alt.capacidade) linhas.push(`Tamanho: ${alt.capacidade.de} → ${alt.capacidade.para} portas`);
  if (alt.portas?.length) {
    linhas.push(`${alt.portas.length === 1 ? "Porta que mudou" : "Portas que mudaram"}: ${alt.portas.join(", ")}`);
  }
  return linhas;
}

/** A coluna ainda não existe no banco (o SQL não foi rodado): o PostgREST avisa assim. */
export function erroColunaAlteracoesAusente(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const m = (err.message ?? "").toLowerCase();
  return err.code === "PGRST204" || err.code === "42703" || (m.includes("alteracoes") && m.includes("column"));
}
