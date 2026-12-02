import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CtoHistoricoAuditoria } from "@/components/dashboard/cto-historico-auditoria";
import { EditCtoForm } from "@/components/dashboard/edit-cto-form";
import { PrazoBanner } from "@/components/dashboard/prazo-cleanup";
import { ErrorNotice } from "@/components/ui/error-notice";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDateTimePtBr } from "@/lib/format";
import { ocupacaoDe } from "@/lib/status/catalog";
import { buildEditFormDefaults } from "@/lib/cto/build-edit-form-defaults";
import { getHistoricoCto } from "@/lib/cto/fetch-historico";
import { createClient } from "@/lib/supabase/server";
import { fetchTecnicoNomes } from "@/lib/tecnicos/queries";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mensagem?: string }>;
};

export default async function EditCtoPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { mensagem } = await searchParams;
  const autoOpenTecnicoDialog = mensagem === "1";
  const supabase = await createClient();

  const { data: cto, error: ctoError } = await supabase
    .from("cadastro_cto")
    .select(
      "id, cidade, bairro, rua, identificacao_cto, sem_identificacao, tecnologia, possui_cordoaria, hw_ct, hw_cb, hw_cd, hw_bk, valor_caixa, area_caixa, tecnico_campo, contrato, bko_nome, observacoes, olt, slot, pon, capacidade, vagas_atuais, ultimo_cleanup",
    )
    .eq("id", id)
    .maybeSingle();

  if (ctoError || !cto) {
    notFound();
  }

  const { data: lotes, error: lotesError } = await supabase
    .from("lotes_cto")
    .select("numero_porta, status, contrato")
    .eq("cto_id", id)
    .order("numero_porta", { ascending: true });

  if (lotesError) {
    return (
      <div className="space-y-4">
        <BackLink />
        <ErrorNotice
          title="Não foi possível carregar as portas desta CTO."
          detail={lotesError.message}
          retryHref={`/dashboard/cto/${id}`}
        />
      </div>
    );
  }

  const lotesList = lotes ?? [];
  if (lotesList.length !== cto.capacidade) {
    return (
      <div className="space-y-4">
        <BackLink />
        <div className="rounded-2xl border border-warning/50 bg-card px-4 py-4 shadow-sm" role="alert">
          <p className="font-medium text-sm">Esta CTO está com as portas incompletas.</p>
          <p className="mt-1 text-muted-foreground text-sm">
            Ela é de {cto.capacidade} portas, mas tem {lotesList.length} registradas. Peça ao
            administrador para corrigir no banco antes de atualizar.
          </p>
        </div>
      </div>
    );
  }

  const defaults = buildEditFormDefaults(cto, lotesList);
  const { data: historico, error: historicoError } = await getHistoricoCto(
    supabase,
    id,
  );

  let tecnicos: string[] = [];
  try {
    tecnicos = await fetchTecnicoNomes(supabase);
  } catch {
    tecnicos = [];
  }

  const local = [cto.cidade, cto.bairro?.trim(), cto.rua?.trim()].filter(Boolean).join(" · ");
  const ocupacao = ocupacaoDe(cto.vagas_atuais ?? 0);

  return (
    <div className="space-y-5">
      <div>
        <BackLink />
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-2xl text-foreground sm:text-3xl">
            {cto.sem_identificacao ? "CTO sem identificação" : cto.identificacao_cto}
          </h1>
          <StatusBadge entry={ocupacao}>
            {`${ocupacao.label} · ${cto.vagas_atuais ?? 0} de ${cto.capacidade} livres`}
          </StatusBadge>
        </div>
        <p className="mt-1 text-muted-foreground text-sm">
          {local}
          {" · "}último clean up {formatDateTimePtBr(cto.ultimo_cleanup)}
        </p>
      </div>

      {/* key: depois de salvar, a data do clean up muda e a tela recomeça com os dados novos. */}
      <PrazoBanner
        key={`banner-${cto.ultimo_cleanup ?? ""}`}
        ultimoCleanup={cto.ultimo_cleanup}
        acabouDeSalvar={autoOpenTecnicoDialog}
      />

      <EditCtoForm
        key={`form-${cto.ultimo_cleanup ?? ""}`}
        defaultValues={defaults}
        tecnicos={tecnicos}
        autoOpenTecnicoDialog={autoOpenTecnicoDialog}
      />

      <CtoHistoricoAuditoria items={historico} errorMessage={historicoError} />
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/dashboard"
      className="inline-flex items-center gap-1 rounded-md text-muted-foreground text-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ArrowLeft className="size-3.5" aria-hidden />
      CTOs
    </Link>
  );
}
