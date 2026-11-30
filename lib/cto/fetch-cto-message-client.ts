import { buildEditFormDefaults } from "@/lib/cto/build-edit-form-defaults";
import { buildTecnicoCleanUpMessage } from "@/lib/cto/format-tecnico-message";
import { avisoPrazoLinha, type PrazoCleanup } from "@/lib/cto/prazo-cleanup";
import { createClient } from "@/lib/supabase/client";

/** Mesmas colunas que a tela da CTO usa para montar o formulário (só leitura). */
const CTO_COLUMNS =
  "id, cidade, bairro, rua, identificacao_cto, sem_identificacao, tecnologia, possui_cordoaria, hw_ct, hw_cb, hw_cd, hw_bk, valor_caixa, area_caixa, tecnico_campo, contrato, bko_nome, observacoes, olt, slot, pon, capacidade";

/**
 * Monta, no navegador, a mesma "Mensagem para o técnico" da tela da CTO, com o aviso de prazo em cima.
 * Só lê do banco; não grava nada.
 */
export async function buildAvisoPrazoMessage(ctoId: string, prazo: PrazoCleanup): Promise<string> {
  const supabase = createClient();
  const [{ data: cto, error: ctoError }, { data: lotes, error: lotesError }] = await Promise.all([
    supabase.from("cadastro_cto").select(CTO_COLUMNS).eq("id", ctoId).maybeSingle(),
    supabase
      .from("lotes_cto")
      .select("numero_porta, status, contrato")
      .eq("cto_id", ctoId)
      .order("numero_porta", { ascending: true }),
  ]);
  if (ctoError || lotesError) throw new Error((ctoError ?? lotesError)?.message ?? "Erro ao ler a CTO");
  if (!cto) throw new Error("CTO não encontrada");
  // Mesma regra da tela da CTO: com portas faltando, a mensagem sairia errada.
  if ((lotes ?? []).length !== (cto as { capacidade: number }).capacidade) {
    throw new Error("PORTAS_INCOMPLETAS");
  }
  const values = buildEditFormDefaults(cto as Parameters<typeof buildEditFormDefaults>[0], lotes ?? []);
  return `${avisoPrazoLinha(prazo)}\n\n${buildTecnicoCleanUpMessage(values)}`;
}
