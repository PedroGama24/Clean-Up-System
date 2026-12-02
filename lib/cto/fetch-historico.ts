import type { SupabaseClient } from "@supabase/supabase-js";

import { erroColunaAlteracoesAusente, type HistoricoAlteracoes } from "@/lib/cto/historico-alteracoes";

export type HistoricoCtoItem = {
  id: string;
  cto_id: string;
  bko_nome: string;
  acao: string;
  contrato: string | null;
  created_at: string;
  /** O que mudou (só existe depois do SQL de 02/12/2026 e para atualizações feitas a partir daí). */
  alteracoes?: HistoricoAlteracoes | null;
};

/**
 * Registros de `historico_cto` de uma CTO, do mais recente para o mais antigo.
 */
export async function getHistoricoCto(
  supabase: SupabaseClient,
  ctoId: string,
): Promise<{ data: HistoricoCtoItem[]; error: string | null }> {
  const consulta = (colunas: string) =>
    supabase
      .from("historico_cto")
      .select(colunas)
      .eq("cto_id", ctoId)
      .order("created_at", { ascending: false });
  let { data, error } = await consulta("id, cto_id, bko_nome, acao, contrato, created_at, alteracoes");
  // Banco ainda sem a coluna nova: lê como antes.
  if (erroColunaAlteracoesAusente(error)) {
    ({ data, error } = await consulta("id, cto_id, bko_nome, acao, contrato, created_at"));
  }

  if (error) {
    return { data: [], error: error.message };
  }
  return { data: (data ?? []) as unknown as HistoricoCtoItem[], error: null };
}
