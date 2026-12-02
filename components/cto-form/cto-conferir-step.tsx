"use client";

import type { FieldErrors, UseFormRegister } from "react-hook-form";

import type { PortaValue } from "@/components/cto-form/portas-editor";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import { calcularAlteracoes, descreverAlteracoes } from "@/lib/cto/historico-alteracoes";
import { resolveIdentificacaoCtoForPersist } from "@/lib/cto/resolve-identificacao-cto";
import { PORT_STATUS_CATALOG, portStatusEntry } from "@/lib/status/catalog";
import type { NovaCtoFormValues } from "@/lib/validations/nova-cto";

function Dado({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="break-words text-sm">{value || "—"}</dd>
    </div>
  );
}

/** Passo final: o resumo do que vai ser salvo e as observações (regra 4: fim claro). */
export function CtoConferirStep({
  values,
  register,
  errors,
  original,
  antesAtendimento,
  idPrefix = "",
}: {
  values: NovaCtoFormValues;
  register: UseFormRegister<NovaCtoFormValues>;
  errors: FieldErrors<NovaCtoFormValues>;
  original?: PortaValue[];
  /** Só no Atualizar: contrato, técnico e tamanho de antes. */
  antesAtendimento?: { contrato: string; tecnico: string; rua: string; capacidade: number };
  idPrefix?: string;
}) {
  const p = idPrefix ? `${idPrefix}_` : "";
  // Mesmo texto que vai para o banco (lib/cto/resolve-identificacao-cto.ts).
  const identificacao = values.semIdentificacao
    ? "Sem identificação"
    : resolveIdentificacaoCtoForPersist(values) || "—";
  const contagem = PORT_STATUS_CATALOG.map((entry) => ({
    entry,
    n: values.portas.filter((porta) => porta.status === entry.value).length,
  })).filter((c) => c.n > 0);
  const comContrato = values.portas.filter((porta) => (porta.contrato ?? "").trim());
  // No Atualizar: a mesma lista "antes → agora" que vai para o histórico (não vai na mensagem do técnico).
  const mudancas =
    original && antesAtendimento
      ? descreverAlteracoes(
          calcularAlteracoes(
            { ...antesAtendimento, portas: original },
            {
              contrato: values.contrato,
              tecnico: values.tecnico_campo,
              rua: values.rua,
              capacidade: values.capacidade,
              portas: values.portas,
            },
          ),
        )
      : [];

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
        <h3 className="font-medium text-base">A caixa</h3>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Dado label="Identificação" value={identificacao} />
          <Dado label="Cidade" value={values.cidade} />
          <Dado label="Bairro" value={values.bairro} />
          <Dado label="Rua" value={values.rua} />
          <Dado label="OLT · Slot · PON" value={[values.olt, values.slot, values.pon].filter(Boolean).join(" · ")} />
          <Dado label="Técnico" value={values.tecnico_campo} />
          <Dado label="Contrato do atendimento" value={values.contrato} />
          <Dado label="Tamanho" value={`${values.capacidade} portas`} />
        </dl>
      </section>

      <section className="space-y-3 rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
        <h3 className="font-medium text-base">As portas</h3>
        <div className="flex flex-wrap gap-2">
          {contagem.map(({ entry, n }) => (
            <StatusBadge key={entry.value} entry={entry}>
              {`${n} · ${entry.label}`}
            </StatusBadge>
          ))}
        </div>
        {original ? (
          mudancas.length === 0 ? (
            <p className="text-sm">Nada mudou. Salvar registra o clean up de hoje assim mesmo.</p>
          ) : (
            <div className="rounded-xl bg-muted/60 px-3 py-2 text-sm">
              <p className="font-medium">O que vai mudar (fica no histórico)</p>
              <ul className="mt-1 space-y-0.5">
                {mudancas.map((linha) => (
                  <li key={linha} className="break-words">
                    {linha}
                  </li>
                ))}
              </ul>
            </div>
          )
        ) : null}
        {comContrato.length > 0 ? (
          <ul className="max-h-44 space-y-1 overflow-y-auto text-sm">
            {comContrato.map((porta) => (
              <li key={porta.numero_porta} className="flex items-center justify-between gap-2">
                <span>
                  Porta {porta.numero_porta} · {portStatusEntry(porta.status).label}
                </span>
                <span className="tabular-nums">{porta.contrato}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="space-y-3 rounded-2xl border bg-card p-4 shadow-sm sm:p-5 lg:col-span-2">
        <Field data-invalid={!!errors.observacoes}>
          <FieldLabel htmlFor={`${p}observacoes`}>Observações (opcional)</FieldLabel>
          <Textarea
            id={`${p}observacoes`}
            rows={4}
            placeholder="Algo que a equipe ou o técnico precise saber…"
            {...register("observacoes")}
          />
          <FieldError errors={[errors.observacoes]} />
        </Field>
      </section>
    </div>
  );
}
