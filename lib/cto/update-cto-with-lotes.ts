import type { SupabaseClient } from "@supabase/supabase-js";

import { PORT_STATUS, portStatusRequiresContract } from "@/lib/constants/cto";
import { tecnicoExists } from "@/lib/tecnicos/queries";
import { editCtoFormSchema } from "@/lib/validations/edit-cto";

import { buildCadastroCtoPersistHeader } from "./cadastro-cto-persist-header";
import {
  DUPLICATE_IDENTIFICACAO_CTO_MESSAGE,
  findCadastroCtoDuplicateByIdentificacao,
} from "./check-duplicate-identificacao-cto";
import { calcularAlteracoes, erroColunaAlteracoesAusente } from "./historico-alteracoes";
import { resolveBkoNome } from "./resolve-bko-nome";

function parseOptionalInt(s: string | undefined): number | null {
  if (!s?.trim()) return null;
  const n = Number(s);
  return Number.isInteger(n) ? n : null;
}

/**
 * Atualiza cabeçalho da CTO e substitui todos os lotes (delete + insert).
 * A trigger `trg_lotes_recalc_cto` recalcula `vagas_atuais` e `ultimo_cleanup`.
 *
 * Capacidade 16→8: o payload deve trazer só portas 1–8; lotes 9–16 somem no replace.
 * Capacidade 8→16: se vierem só 8 portas, completa 9–16 como Livre - Sem Queda antes do insert.
 */
export async function updateCtoWithLotesForUser(
  supabase: SupabaseClient,
  input: unknown,
): Promise<{ success: true } | { error: string }> {
  const parsed = editCtoFormSchema.safeParse(input);
  if (!parsed.success) {
    const msg =
      parsed.error.issues[0]?.message ??
      "Não foi possível validar o formulário.";
    return { error: msg };
  }

  const data = parsed.data;

  const { data: prevRow, error: prevErr } = await supabase
    .from("cadastro_cto")
    .select("capacidade, tecnico_campo, contrato, rua")
    .eq("id", data.id)
    .maybeSingle();

  if (prevErr) {
    return { error: prevErr.message };
  }
  const prevCap = (prevRow?.capacidade ?? data.capacidade) as 8 | 16;

  // Aceita nomes da base; mantém o valor histórico já salvo nesta CTO mesmo que
  // o técnico tenha sido removido (não quebra a edição de registros antigos).
  const prevTecnico = (prevRow?.tecnico_campo ?? "").trim();
  if (
    data.tecnico_campo !== prevTecnico &&
    !(await tecnicoExists(supabase, data.tecnico_campo))
  ) {
    return { error: "Técnico inválido. Selecione um técnico cadastrado." };
  }

  let portasNormalized = [...data.portas];
  if (prevCap === 8 && data.capacidade === 16 && portasNormalized.length === 8) {
    for (let n = 9; n <= 16; n++) {
      portasNormalized.push({
        numero_porta: n,
        status: PORT_STATUS.LIVRE_SEM_QUEDA,
        contrato: "",
      });
    }
  }
  if (prevCap === 16 && data.capacidade === 8) {
    portasNormalized = portasNormalized.filter((p) => p.numero_porta <= 8);
  }

  if (portasNormalized.length !== data.capacidade) {
    return {
      error: "Número de portas não confere com a capacidade selecionada.",
    };
  }

  const slot = parseOptionalInt(data.slot);
  const pon = parseOptionalInt(data.pon);
  const observacoes =
    data.observacoes?.trim() === "" || data.observacoes == null
      ? null
      : data.observacoes.trim();

  // Como as portas estavam antes de salvar, para registrar no histórico o que mudou.
  const { data: prevLotes, error: prevLotesError } = await supabase
    .from("lotes_cto")
    .select("numero_porta, status, contrato")
    .eq("cto_id", data.id);

  const bko_nome = await resolveBkoNome(supabase);
  const headerExtras = buildCadastroCtoPersistHeader(data);

  const dup = await findCadastroCtoDuplicateByIdentificacao(
    supabase,
    {
      identificacaoCto: headerExtras.identificacao_cto,
      olt: data.olt,
      slot: data.slot,
      pon: data.pon,
      tecnologia: headerExtras.tecnologia,
      excludeCtoId: data.id,
    },
  );
  if (dup.duplicate) {
    return { error: dup.message };
  }

  const { error: updateError } = await supabase
    .from("cadastro_cto")
    .update({
      cidade: data.cidade,
      bairro: data.bairro.trim(),
      rua: data.rua.trim(),
      sem_identificacao: data.semIdentificacao,
      identificacao_cto: headerExtras.identificacao_cto,
      tecnologia: headerExtras.tecnologia,
      possui_cordoaria: headerExtras.possui_cordoaria,
      hw_ct: headerExtras.hw_ct,
      hw_cb: headerExtras.hw_cb,
      hw_cd: headerExtras.hw_cd,
      hw_bk: headerExtras.hw_bk,
      valor_caixa: headerExtras.valor_caixa,
      area_caixa: headerExtras.area_caixa,
      tecnico_campo: data.tecnico_campo,
      contrato: data.contrato.trim(),
      bko_nome,
      observacoes,
      olt: data.olt?.trim() || null,
      slot,
      pon,
      capacidade: data.capacidade,
    })
    .eq("id", data.id);

  if (updateError) {
    if (updateError.code === "23505") {
      return { error: DUPLICATE_IDENTIFICACAO_CTO_MESSAGE };
    }
    return { error: updateError.message };
  }

  const lotes = portasNormalized.map((p) => ({
    cto_id: data.id,
    numero_porta: p.numero_porta,
    status: p.status,
    contrato: portStatusRequiresContract(p.status)
      ? p.contrato!.trim()
      : null,
  }));

  const { error: deleteError } = await supabase
    .from("lotes_cto")
    .delete()
    .eq("cto_id", data.id);

  if (deleteError) {
    return { error: deleteError.message };
  }

  const { error: insertError } = await supabase.from("lotes_cto").insert(lotes);

  if (insertError) {
    return { error: insertError.message };
  }

  const alteracoes = calcularAlteracoes(
    {
      contrato: prevRow?.contrato ?? "",
      tecnico: prevTecnico,
      rua: prevRow?.rua ?? "",
      capacidade: prevCap,
      portas: prevLotesError ? null : (prevLotes ?? []),
    },
    {
      contrato: data.contrato,
      tecnico: data.tecnico_campo,
      rua: data.rua,
      capacidade: data.capacidade,
      portas: lotes,
    },
  );
  const historicoBase = {
    cto_id: data.id,
    bko_nome,
    acao: "Atualização",
    contrato: data.contrato.trim(),
  };
  let { error: historicoError } = await supabase
    .from("historico_cto")
    .insert({ ...historicoBase, alteracoes });
  // Enquanto o SQL da coluna `alteracoes` não for rodado no banco, grava como antes.
  if (erroColunaAlteracoesAusente(historicoError)) {
    ({ error: historicoError } = await supabase.from("historico_cto").insert(historicoBase));
  }
  if (historicoError) {
    return { error: historicoError.message };
  }

  return { success: true };
}
