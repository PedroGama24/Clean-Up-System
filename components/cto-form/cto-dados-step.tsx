"use client";

import type { Control, FieldErrors, UseFormRegister } from "react-hook-form";
import { Controller } from "react-hook-form";

import { CtoStep1IdentificacaoFields } from "@/components/dashboard/cto-step1-identificacao-fields";
import { TecnicoCampoCombobox } from "@/components/dashboard/tecnico-campo-combobox";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CTO_CIDADES } from "@/lib/constants/cto-cidades";
import { sanitizeDigitsInput, sanitizeOltInput } from "@/lib/cto/form-input-sanitize";
import { cn } from "@/lib/utils";
import type { NovaCtoFormValues } from "@/lib/validations/nova-cto";

function Obrigatorio() {
  return (
    <span className="text-destructive" aria-hidden>
      *
    </span>
  );
}

function Secao({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
      <div>
        <h3 className="font-medium text-base">{title}</h3>
        {hint ? <p className="text-muted-foreground text-sm">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

/**
 * Passo 1 do Novo clean up e do Atualizar: os dados da caixa, em blocos com nome
 * (onde fica, identificação, rede, operação, capacidade). Os campos e regras são os mesmos de antes.
 */
export function CtoDadosStep({
  control,
  register,
  errors,
  cidade,
  tecnologia,
  semIdentificacao,
  tecnicos,
  capacidade,
  onCapacidadeChange,
  idPrefix = "",
}: {
  control: Control<NovaCtoFormValues>;
  register: UseFormRegister<NovaCtoFormValues>;
  errors: FieldErrors<NovaCtoFormValues>;
  cidade: string;
  tecnologia: string;
  semIdentificacao: boolean;
  tecnicos: string[];
  capacidade: 8 | 16;
  onCapacidadeChange: (cap: 8 | 16) => void;
  idPrefix?: string;
}) {
  const p = idPrefix ? `${idPrefix}_` : "";
  const oltReg = register("olt");
  const slotReg = register("slot");
  const ponReg = register("pon");
  const contratoReg = register("contrato");

  return (
    <div className="space-y-4">
      <Secao title="Onde fica">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field data-invalid={!!errors.cidade}>
            <FieldLabel htmlFor={`${p}cidade`}>
              Cidade
              <Obrigatorio />
            </FieldLabel>
            <Controller
              name="cidade"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange} required>
                  <SelectTrigger id={`${p}cidade`} className="h-8 w-full" size="default" aria-required>
                    <SelectValue placeholder="Selecione a cidade" />
                  </SelectTrigger>
                  <SelectContent>
                    {CTO_CIDADES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <FieldError errors={[errors.cidade]} />
          </Field>
          <Field data-invalid={!!errors.bairro}>
            <FieldLabel htmlFor={`${p}bairro`}>
              Bairro
              <Obrigatorio />
            </FieldLabel>
            <Input id={`${p}bairro`} autoComplete="off" {...register("bairro")} />
            <FieldError errors={[errors.bairro]} />
          </Field>
          <Field data-invalid={!!errors.rua}>
            <FieldLabel htmlFor={`${p}rua`}>
              Rua
              <Obrigatorio />
            </FieldLabel>
            <Input id={`${p}rua`} autoComplete="off" {...register("rua")} />
            <FieldError errors={[errors.rua]} />
          </Field>
        </div>
      </Secao>

      <Secao title="Identificação da caixa">
        <div className="flex items-start gap-2 rounded-xl bg-muted/60 p-3">
          <Controller
            name="semIdentificacao"
            control={control}
            render={({ field }) => (
              <Checkbox
                id={`${p}sem-ident`}
                className="mt-0.5"
                checked={field.value}
                onCheckedChange={(c) => field.onChange(!!c)}
              />
            )}
          />
          <div className="min-w-0">
            <Label htmlFor={`${p}sem-ident`} className="font-medium text-sm leading-snug">
              CTO sem identificação visual
            </Label>
            <p className="text-muted-foreground text-xs">Marque quando a caixa não tem etiqueta.</p>
          </div>
        </div>
        {!semIdentificacao ? (
          <CtoStep1IdentificacaoFields
            control={control}
            register={register}
            errors={errors}
            cidade={cidade}
            tecnologia={tecnologia}
            idPrefix={idPrefix}
          />
        ) : null}
      </Secao>

      <div className="grid gap-4 lg:grid-cols-2">
        <Secao title="Rede">
          <Field data-invalid={!!errors.olt}>
            <FieldLabel htmlFor={`${p}olt`}>
              OLT
              <Obrigatorio />
            </FieldLabel>
            <Input
              id={`${p}olt`}
              autoComplete="off"
              {...oltReg}
              onChange={(e) => {
                e.target.value = sanitizeOltInput(e.target.value);
                oltReg.onChange(e);
              }}
            />
            <FieldError errors={[errors.olt]} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field data-invalid={!!errors.slot}>
              <FieldLabel htmlFor={`${p}slot`}>
                Slot
                <Obrigatorio />
              </FieldLabel>
              <Input
                id={`${p}slot`}
                inputMode="numeric"
                autoComplete="off"
                {...slotReg}
                onChange={(e) => {
                  e.target.value = sanitizeDigitsInput(e.target.value);
                  slotReg.onChange(e);
                }}
              />
              <FieldError errors={[errors.slot]} />
            </Field>
            <Field data-invalid={!!errors.pon}>
              <FieldLabel htmlFor={`${p}pon`}>
                PON
                <Obrigatorio />
              </FieldLabel>
              <Input
                id={`${p}pon`}
                inputMode="numeric"
                autoComplete="off"
                {...ponReg}
                onChange={(e) => {
                  e.target.value = sanitizeDigitsInput(e.target.value);
                  ponReg.onChange(e);
                }}
              />
              <FieldError errors={[errors.pon]} />
            </Field>
          </div>
        </Secao>

        <Secao title="Atendimento">
          <Field data-invalid={!!errors.tecnico_campo}>
            <FieldLabel htmlFor={`${p}tecnico_campo`}>
              Técnico de campo
              <Obrigatorio />
            </FieldLabel>
            <Controller
              name="tecnico_campo"
              control={control}
              render={({ field }) => (
                <TecnicoCampoCombobox
                  id={`${p}tecnico_campo`}
                  value={field.value}
                  onChange={field.onChange}
                  tecnicos={tecnicos}
                  invalid={!!errors.tecnico_campo}
                />
              )}
            />
            <FieldError errors={[errors.tecnico_campo]} />
          </Field>
          <Field data-invalid={!!errors.contrato}>
            <FieldLabel htmlFor={`${p}contrato`}>
              Contrato do atendimento
              <Obrigatorio />
            </FieldLabel>
            <Input
              id={`${p}contrato`}
              inputMode="numeric"
              autoComplete="off"
              {...contratoReg}
              onChange={(e) => {
                e.target.value = sanitizeDigitsInput(e.target.value);
                contratoReg.onChange(e);
              }}
            />
            <FieldError errors={[errors.contrato]} />
          </Field>
        </Secao>
      </div>

      <Secao title="Tamanho da caixa" hint="Quantas portas esta CTO tem?">
        <div
          role="radiogroup"
          aria-label="Capacidade da caixa"
          className="inline-flex rounded-full border bg-muted p-1"
          onKeyDown={(e) => {
            if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
              e.preventDefault();
              const next = capacidade === 8 ? 16 : 8;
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
              aria-checked={capacidade === cap}
              tabIndex={capacidade === cap ? 0 : -1}
              onClick={() => onCapacidadeChange(cap)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring",
                capacidade === cap ? "bg-card font-medium shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {cap} portas
            </button>
          ))}
        </div>
        <FieldError errors={[errors.capacidade]} />
      </Secao>
    </div>
  );
}
