"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { CtoConferirStep } from "@/components/cto-form/cto-conferir-step";
import { CtoDadosStep } from "@/components/cto-form/cto-dados-step";
import { FormStepper } from "@/components/cto-form/form-stepper";
import {
  dadosSnapshot,
  PortasEditor,
  portasProblemMessage,
  type PortaErrors,
} from "@/components/cto-form/portas-editor";
import { StepFooter } from "@/components/cto-form/step-footer";
import { isCidadeComTecnologiaSp } from "@/lib/constants/cto-cidades";
import { PORT_STATUS, type PortStatus } from "@/lib/constants/cto";
import { checkCtoDuplicateAtStep1 } from "@/lib/cto/check-duplicate-cto-client";
import { getNovaCtoStep1TriggerFieldNames } from "@/lib/cto/nova-cto-step1-trigger-fields";
import {
  novaCtoFormSchema,
  type NovaCtoFormValues,
} from "@/lib/validations/nova-cto";

type NovaCtoFormProps = {
  /** Nomes de técnicos disponíveis (origem dinâmica em `tecnicos.nome`). */
  tecnicos: string[];
};

const STEPS = ["Dados da caixa", "Portas", "Conferir e salvar"];

export function NovaCtoForm({ tecnicos }: NovaCtoFormProps) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const enteredConferirAt = useRef(0);

  const form = useForm<NovaCtoFormValues>({
    resolver: zodResolver(novaCtoFormSchema),
    defaultValues: {
      cidade: "BMA",
      bairro: "",
      rua: "",
      semIdentificacao: false,
      identificacao_cto: "",
      tecnologia: "",
      possui_cordoaria: undefined,
      hw_ct: "",
      hw_cb: "",
      hw_cd: "",
      hw_bk: "",
      area_caixa: "",
      valor_caixa: "",
      tecnico_campo: "",
      contrato: "",
      olt: "",
      slot: "",
      pon: "",
      observacoes: "",
      capacidade: 8,
      portas: [],
    },
  });

  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    clearErrors,
    trigger,
    getValues,
    formState: { errors, isSubmitted },
  } = form;

  const cidade = watch("cidade");
  const semIdentificacao = watch("semIdentificacao");
  const tecnologia = watch("tecnologia") ?? "";
  const capacidade = watch("capacidade");
  const portas = watch("portas");
  const prevSemIdent = useRef<boolean | null>(null);

  // Mesmas regras de antes: trocar a cidade ou marcar "sem identificação" limpa os campos que deixam de valer.
  const didMountCidade = useRef(false);
  useEffect(() => {
    if (!didMountCidade.current) {
      didMountCidade.current = true;
      return;
    }
    if (isCidadeComTecnologiaSp(cidade)) {
      setValue("area_caixa", "");
      setValue("valor_caixa", "");
    } else {
      setValue("tecnologia", "");
      setValue("hw_ct", "");
      setValue("hw_cb", "");
      setValue("hw_cd", "");
      setValue("hw_bk", "");
      setValue("possui_cordoaria", undefined);
    }
    clearErrors("root");
  }, [cidade, setValue, clearErrors]);

  useEffect(() => {
    if (prevSemIdent.current === null) {
      prevSemIdent.current = semIdentificacao;
      return;
    }
    if (semIdentificacao && !prevSemIdent.current) {
      setValue("identificacao_cto", "");
      setValue("tecnologia", "");
      setValue("possui_cordoaria", undefined);
      setValue("hw_ct", "");
      setValue("hw_cb", "");
      setValue("hw_cd", "");
      setValue("hw_bk", "");
      setValue("area_caixa", "");
      setValue("valor_caixa", "");
    }
    prevSemIdent.current = semIdentificacao;
  }, [semIdentificacao, setValue]);

  function goTo(next: number) {
    setStep(next);
    if (next === 3) enteredConferirAt.current = Date.now();
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    // O botão que tinha o foco some com a troca de passo: leva o foco para o topo do formulário.
    topRef.current?.focus({ preventScroll: true });
  }

  /** Monta as portas só quando ainda não existem ou a capacidade mudou (não apaga o que já foi marcado). */
  function ensurePortRows(cap: 8 | 16) {
    const atual = getValues("portas");
    if (atual.length === cap) return;
    const porNumero = new Map(atual.map((p) => [p.numero_porta, p]));
    setValue(
      "portas",
      Array.from({ length: cap }, (_, i) => {
        const antes = porNumero.get(i + 1);
        return antes ?? { numero_porta: i + 1, status: PORT_STATUS.LIVRE_SEM_QUEDA, contrato: "" };
      }),
    );
  }

  async function goToPortas() {
    clearErrors("root");
    const ok = await trigger([...getNovaCtoStep1TriggerFieldNames(getValues()), "capacidade"]);
    if (!ok) {
      toast.error("Falta preencher alguns campos. Eles estão marcados em vermelho.");
      return;
    }

    const v = getValues();
    setChecking(true);
    try {
      const dup = await checkCtoDuplicateAtStep1({
        cidade: v.cidade,
        semIdentificacao: v.semIdentificacao,
        identificacao_cto: v.identificacao_cto,
        olt: v.olt,
        slot: v.slot,
        pon: v.pon,
        tecnologia: v.tecnologia,
        possui_cordoaria: v.possui_cordoaria,
        hw_ct: v.hw_ct,
        hw_cb: v.hw_cb,
        hw_cd: v.hw_cd,
        hw_bk: v.hw_bk,
        area_caixa: v.area_caixa,
        valor_caixa: v.valor_caixa,
      });
      if (!dup.ok) {
        if ("message" in dup) {
          setError("root", { type: "duplicate", message: dup.message });
        } else {
          toast.error(dup.error);
        }
        return;
      }
    } finally {
      setChecking(false);
    }

    // Se algo mudou enquanto a checagem rodava, confere de novo em vez de seguir com dado não checado.
    if (JSON.stringify(dadosSnapshot(getValues())) !== JSON.stringify(dadosSnapshot(v))) {
      toast.info("Os dados mudaram durante a conferência. Clique em Próximo de novo.");
      return;
    }
    ensurePortRows(getValues("capacidade"));
    goTo(2);
  }

  async function goToConferir() {
    const ok = await trigger(["portas"]);
    if (!ok) {
      toast.error(portasProblemMessage(getValues("portas")));
      return;
    }
    goTo(3);
  }

  function setStatus(indexes: number[], status: PortStatus) {
    for (const i of indexes) {
      setValue(`portas.${i}.status`, status, { shouldValidate: isSubmitted, shouldDirty: true });
    }
  }

  function setContrato(index: number, value: string) {
    setValue(`portas.${index}.contrato`, value, { shouldValidate: isSubmitted || !!errors.portas, shouldDirty: true });
  }

  async function onSubmit(values: NovaCtoFormValues) {
    setSubmitting(true);
    try {
      const res = await fetch("/api/dashboard/cto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = (await res.json()) as
        | { success: true; id: string }
        | { error: string };
      if (!res.ok || "error" in result) {
        toast.error("error" in result ? result.error : "Não foi possível salvar. Tente de novo.");
        return;
      }
      toast.success(
        "Clean up salvo. Agora copie a mensagem para o técnico e envie pelo WhatsApp.",
      );
      router.push(`/dashboard/cto/${result.id}?mensagem=1`);
      router.refresh();
    } catch {
      toast.error("Não foi possível enviar o formulário. Confira a internet e tente de novo.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div ref={topRef} tabIndex={-1} aria-label="Formulário do clean up" className="scroll-mt-20 space-y-5 outline-none">
      <FormStepper steps={STEPS} current={step} onGoTo={goTo} />

      <form
        noValidate
        onSubmit={(e) => {
          // Enter num campo antes do último passo vale como "Próximo", nunca salva pela metade.
          if (step === 1) {
            e.preventDefault();
            void goToPortas();
            return;
          }
          if (step === 2) {
            e.preventDefault();
            void goToConferir();
            return;
          }
          // Clique duplo em "Próximo: conferir" não pode virar "Salvar" (o botão fica no mesmo lugar).
          if (Date.now() - enteredConferirAt.current < 800) {
            e.preventDefault();
            return;
          }
          void handleSubmit(onSubmit)(e);
        }}
      >
        {/* Com vários campos, o Enter só "envia" se houver um botão de envio: aqui ele vale como Próximo. */}
        {step < 3 ? <button type="submit" className="sr-only" tabIndex={-1} aria-hidden="true" /> : null}
        {step === 1 ? (
          <>
            <CtoDadosStep
              control={control}
              register={register}
              errors={errors}
              cidade={cidade}
              tecnologia={tecnologia}
              semIdentificacao={semIdentificacao}
              tecnicos={tecnicos}
              capacidade={capacidade}
              onCapacidadeChange={(cap) => setValue("capacidade", cap, { shouldValidate: true })}
            />
            {errors.root?.message ? (
              <p className="mt-4 rounded-2xl border border-destructive/30 bg-card px-4 py-3 text-destructive text-sm" role="alert">
                {String(errors.root.message)}
              </p>
            ) : null}
            <StepFooter
              step={1}
              total={3}
              label={STEPS[0]!}
              onNext={() => void goToPortas()}
              nextLabel="Próximo: portas"
              busy={checking}
              busyLabel="Conferindo se a CTO já existe…"
            />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <PortasEditor
              portas={portas}
              errors={errors.portas as PortaErrors | undefined}
              onSetStatus={setStatus}
              onSetContrato={setContrato}
            />
            {errors.portas?.message ? (
              <p className="mt-3 text-destructive text-sm" role="alert">
                {String(errors.portas.message)}
              </p>
            ) : null}
            <StepFooter
              step={2}
              total={3}
              label={STEPS[1]!}
              onBack={() => goTo(1)}
              onNext={() => void goToConferir()}
              nextLabel="Próximo: conferir"
              hint="Todas começam como Livre · Sem queda"
            />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <CtoConferirStep values={getValues()} register={register} errors={errors} />
            <StepFooter
              step={3}
              total={3}
              label={STEPS[2]!}
              onBack={() => goTo(2)}
              submit
              nextLabel="Salvar clean up"
              busy={submitting}
              busyLabel="Salvando…"
            />
          </>
        ) : null}
      </form>
    </div>
  );
}
