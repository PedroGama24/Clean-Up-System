"use client";

import type { Control, FieldErrors, UseFormRegister } from "react-hook-form";
import { Controller } from "react-hook-form";

import { TecnicoCampoCombobox } from "@/components/dashboard/tecnico-campo-combobox";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sanitizeDigitsInput } from "@/lib/cto/form-input-sanitize";
import { cn } from "@/lib/utils";
import type { NovaCtoFormValues } from "@/lib/validations/nova-cto";

function Antes({ mudou, texto, id }: { mudou: boolean; texto: string; id: string }) {
  if (!mudou) return null;
  return (
    <p id={id} className="text-muted-foreground text-xs">
      antes: <span className="line-through">{texto || "—"}</span>
    </p>
  );
}

/**
 * Passo "Portas" do Atualizar: contrato, técnico e tamanho num bloco compacto, para trocar sem
 * voltar ao passo 1. Mostra "antes: …" no que mudou (o mesmo vai para o histórico ao salvar).
 */
export function AtendimentoBlock({
  control,
  register,
  errors,
  tecnicos,
  atual,
  antes,
  onCapacidadeChange,
}: {
  control: Control<NovaCtoFormValues>;
  register: UseFormRegister<NovaCtoFormValues>;
  errors: FieldErrors<NovaCtoFormValues>;
  tecnicos: string[];
  atual: { contrato: string; tecnico: string; rua: string; capacidade: 8 | 16 };
  antes: { contrato: string; tecnico: string; rua: string; capacidade: 8 | 16 };
  onCapacidadeChange: (cap: 8 | 16) => void;
}) {
  const contratoReg = register("contrato");
  const mudouRua = atual.rua.trim() !== antes.rua.trim();
  const mudouContrato = atual.contrato.trim() !== antes.contrato.trim();
  const mudouTecnico = atual.tecnico.trim() !== antes.tecnico.trim();
  const mudouCap = atual.capacidade !== antes.capacidade;

  return (
    <section
      aria-labelledby="atendimento-titulo"
      className="rounded-2xl border bg-card p-4 shadow-sm"
    >
      <h3 id="atendimento-titulo" className="mb-3 font-medium text-sm">
        Dados do atendimento
      </h3>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto]">
        <div className="space-y-1.5">
          <Label htmlFor="edit_atend_contrato">Contrato</Label>
          <Input
            id="edit_atend_contrato"
            inputMode="numeric"
            autoComplete="off"
            className={cn("h-9 tabular-nums", mudouContrato && "border-primary")}
            aria-invalid={!!errors.contrato}
            aria-describedby={mudouContrato ? "edit_atend_contrato_antes" : undefined}
            {...contratoReg}
            onChange={(e) => {
              e.target.value = sanitizeDigitsInput(e.target.value);
              void contratoReg.onChange(e);
            }}
          />
          <FieldError errors={[errors.contrato]} />
          <Antes id="edit_atend_contrato_antes" mudou={mudouContrato} texto={antes.contrato} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="edit_atend_tecnico">Técnico</Label>
          <Controller
            name="tecnico_campo"
            control={control}
            render={({ field }) => (
              <TecnicoCampoCombobox
                id="edit_atend_tecnico"
                value={field.value}
                onChange={field.onChange}
                tecnicos={tecnicos}
                invalid={!!errors.tecnico_campo}
              />
            )}
          />
          <FieldError errors={[errors.tecnico_campo]} />
          <Antes id="edit_atend_tecnico_antes" mudou={mudouTecnico} texto={antes.tecnico} />
        </div>
        <div className="space-y-1.5">
          <span id="edit_atend_cap" className="font-medium text-sm">
            Tamanho
          </span>
          <div
            role="radiogroup"
            aria-labelledby="edit_atend_cap"
            aria-describedby={mudouCap ? "edit_atend_cap_antes" : undefined}
            className="flex w-fit rounded-full border bg-muted p-1"
            onKeyDown={(e) => {
              if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
                e.preventDefault();
                const next = atual.capacidade === 8 ? 16 : 8;
                onCapacidadeChange(next);
                e.currentTarget.querySelector<HTMLButtonElement>(`[data-cap="${next}"]`)?.focus();
              }
            }}
          >
            {([8, 16] as const).map((cap) => (
              <button
                key={cap}
                type="button"
                role="radio"
                data-cap={cap}
                aria-checked={atual.capacidade === cap}
                tabIndex={atual.capacidade === cap ? 0 : -1}
                onClick={() => onCapacidadeChange(cap)}
                className={cn(
                  "rounded-full px-3 py-1 text-sm outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring",
                  atual.capacidade === cap ? "bg-card font-medium shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {cap} portas
              </button>
            ))}
          </div>
          <Antes id="edit_atend_cap_antes" mudou={mudouCap} texto={`${antes.capacidade} portas`} />
        </div>
      </div>
      {/* Rua: já vem preenchida; só troque se o endereço mudou (ex.: número da rua). */}
      <div className="mt-4 space-y-1.5">
        <Label htmlFor="edit_atend_rua">
          Rua <span className="font-normal text-muted-foreground">· troque só se mudou</span>
        </Label>
        <Input
          id="edit_atend_rua"
          autoComplete="off"
          className={cn("h-9", mudouRua && "border-primary")}
          aria-invalid={!!errors.rua}
          aria-describedby={mudouRua ? "edit_atend_rua_antes" : undefined}
          {...register("rua")}
        />
        <FieldError errors={[errors.rua]} />
        <Antes id="edit_atend_rua_antes" mudou={mudouRua} texto={antes.rua} />
      </div>
    </section>
  );
}
