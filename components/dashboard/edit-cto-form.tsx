"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MessageSquareText } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Control, FieldErrors, UseFormRegister } from "react-hook-form";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { updateCtoAction } from "@/app/dashboard/cto/[id]/actions";
import { CtoConferirStep } from "@/components/cto-form/cto-conferir-step";
import { AtendimentoBlock } from "@/components/cto-form/atendimento-block";
import { CtoDadosStep } from "@/components/cto-form/cto-dados-step";
import { FormStepper } from "@/components/cto-form/form-stepper";
import {
  dadosSnapshot,
  PortasEditor,
  portasProblemMessage,
  type PortaErrors,
} from "@/components/cto-form/portas-editor";
import { StepFooter } from "@/components/cto-form/step-footer";
import { CtoTecnicoMessageDialog } from "@/components/dashboard/cto-tecnico-message-dialog";
import { Button } from "@/components/ui/button";
import { isCidadeComTecnologiaSp } from "@/lib/constants/cto-cidades";
import { PORT_STATUS, type PortStatus } from "@/lib/constants/cto";
import { checkCtoDuplicateAtStep1 } from "@/lib/cto/check-duplicate-cto-client";
import { getNovaCtoStep1TriggerFieldNames } from "@/lib/cto/nova-cto-step1-trigger-fields";
import {
  editCtoFormSchema,
  type EditCtoFormValues,
} from "@/lib/validations/edit-cto";
import type { NovaCtoFormValues } from "@/lib/validations/nova-cto";

type EditCtoFormProps = {
  defaultValues: EditCtoFormValues;
  /** Nomes de técnicos disponíveis (origem dinâmica em `tecnicos.nome`). */
  tecnicos: string[];
  /** Abre o modal de mensagem para técnico (ex.: após cadastrar CTO nova). */
  autoOpenTecnicoDialog?: boolean;
};

const STEPS = ["Dados da caixa", "Portas", "Conferir e salvar"];

export function EditCtoForm({
  defaultValues,
  tecnicos,
  autoOpenTecnicoDialog = false,
}: EditCtoFormProps) {
  const router = useRouter();
  const pathname = usePathname();
  // Quem atualiza normalmente só mexe nas portas: começa direto nelas.
  const [step, setStep] = useState(2);
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(false);
  const [tecnicoDialogOpen, setTecnicoDialogOpen] = useState(false);
  const didAutoOpenTecnico = useRef(false);
  const topRef = useRef<HTMLDivElement>(null);
  const enteredConferirAt = useRef(0);
  const [original] = useState(() => defaultValues.portas.map((p) => ({ ...p })));
  const [antesAtendimento] = useState(() => ({
    contrato: defaultValues.contrato,
    tecnico: defaultValues.tecnico_campo,
    rua: defaultValues.rua,
    capacidade: defaultValues.capacidade,
  }));

  useEffect(() => {
    if (!autoOpenTecnicoDialog || didAutoOpenTecnico.current) return;
    didAutoOpenTecnico.current = true;
    setTecnicoDialogOpen(true);
    router.replace(pathname, { scroll: false });
  }, [autoOpenTecnicoDialog, pathname, router]);

  const form = useForm<EditCtoFormValues>({
    resolver: zodResolver(editCtoFormSchema),
    defaultValues,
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

  // Mesmas regras de antes ao trocar a cidade ou marcar "sem identificação".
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

  /** Mesma regra de antes: 8 → 16 acrescenta as portas 9–16 livres; 16 → 8 fica só com as 8 primeiras. */
  // Portas 9–16 guardadas ao trocar 16 → 8: se a pessoa voltar para 16 antes de salvar, elas voltam como estavam.
  const portasGuardadas = useRef<EditCtoFormValues["portas"] | null>(null);
  function syncPortasForNewCapacity(newCap: 8 | 16) {
    const cur = getValues("portas");
    if (newCap === 16 && cur.length === 8) {
      setValue("portas", [
        ...cur,
        ...(portasGuardadas.current ??
          Array.from({ length: 8 }, (_, i) => ({
            numero_porta: 9 + i,
            status: PORT_STATUS.LIVRE_SEM_QUEDA,
            contrato: "",
          }))),
      ]);
      portasGuardadas.current = null;
    } else if (newCap === 8 && cur.length === 16) {
      portasGuardadas.current = cur.filter((p) => p.numero_porta > 8);
      setValue("portas", cur.filter((p) => p.numero_porta <= 8));
    }
  }

  /** Mesma checagem de duplicidade de antes (ignorando esta própria CTO). true = pode seguir. */
  async function runDuplicateCheck(): Promise<boolean> {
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
        excludeCtoId: v.id,
      });
      if (!dup.ok) {
        if ("message" in dup) {
          setError("root", { type: "duplicate", message: dup.message });
          goTo(1);
        } else {
          toast.error(dup.error);
        }
        return false;
      }
      // Algo mudou enquanto a checagem rodava: confere de novo em vez de seguir com dado não checado.
      if (JSON.stringify(dadosSnapshot(getValues())) !== JSON.stringify(dadosSnapshot(v))) {
        toast.info("Os dados mudaram durante a conferência. Clique em Próximo de novo.");
        return false;
      }
      return true;
    } finally {
      setChecking(false);
    }
  }

  async function goToPortasFromDados() {
    clearErrors("root");
    const ok = await trigger(getNovaCtoStep1TriggerFieldNames(getValues()));
    if (!ok) {
      toast.error("Falta preencher alguns campos. Eles estão marcados em vermelho.");
      return;
    }
    if (!(await runDuplicateCheck())) return;
    goTo(2);
  }

  async function goToConferir() {
    // Contrato e técnico ficam no bloco deste passo: o erro aparece ali mesmo.
    if (!(await trigger(["contrato", "tecnico_campo", "rua"]))) {
      toast.error("Confira contrato, técnico e rua, marcados em vermelho.");
      return;
    }
    // Os dados da caixa também precisam estar certos para salvar (o passo 1 pode ter sido pulado).
    clearErrors("root");
    const okDados = await trigger(getNovaCtoStep1TriggerFieldNames(getValues()));
    if (!okDados) {
      toast.error("Há dados da caixa para corrigir. Volte ao passo 1.");
      goTo(1);
      return;
    }
    const ok = await trigger(["portas"]);
    if (!ok) {
      toast.error(portasProblemMessage(getValues("portas")));
      return;
    }
    // Como no formulário antigo, a duplicidade é sempre conferida antes de salvar.
    if (!(await runDuplicateCheck())) return;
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

  async function onSubmit(values: EditCtoFormValues) {
    setSubmitting(true);
    try {
      const result = await updateCtoAction(values);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("Clean up de hoje registrado. Copie a mensagem e envie para o técnico.");
      // Igual ao Novo clean up: abre a tela da CTO já com a mensagem para o técnico.
      router.push(`/dashboard/cto/${values.id}?mensagem=1`);
      router.refresh();
    } catch {
      toast.error("Não foi possível salvar. Confira a internet e tente de novo.");
    } finally {
      setSubmitting(false);
    }
  }

  const novaControl = control as unknown as Control<NovaCtoFormValues>;
  const novaRegister = register as unknown as UseFormRegister<NovaCtoFormValues>;
  const novaErrors = errors as unknown as FieldErrors<NovaCtoFormValues>;

  return (
    <div ref={topRef} tabIndex={-1} aria-label="Formulário do clean up" className="scroll-mt-20 space-y-5 outline-none">
      <input type="hidden" {...register("id")} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FormStepper
          steps={STEPS}
          current={step}
          onGoTo={goTo}
        />
        <Button
          type="button"
          variant="outline"
          className="h-9 rounded-full px-4"
          onClick={() => setTecnicoDialogOpen(true)}
        >
          <MessageSquareText aria-hidden />
          Mensagem para o técnico
        </Button>
      </div>

      {step === 2 ? (
        <p className="text-muted-foreground text-sm">
          Confira contrato, técnico e rua, mude só as portas que mudaram e salve.{" "}
          <button
            type="button"
            className="font-medium text-primary-text underline-offset-4 hover:underline"
            onClick={() => goTo(1)}
          >
            Outros dados da caixa
          </button>
        </p>
      ) : null}

      <form
        noValidate
        onSubmit={(e) => {
          // Enter antes do último passo vale como "Próximo", nunca salva pela metade.
          if (step === 1) {
            e.preventDefault();
            void goToPortasFromDados();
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
              control={novaControl}
              register={novaRegister}
              errors={novaErrors}
              cidade={cidade}
              tecnologia={tecnologia}
              semIdentificacao={semIdentificacao}
              tecnicos={tecnicos}
              capacidade={capacidade}
              onCapacidadeChange={(cap) => {
                if (cap !== getValues("capacidade")) syncPortasForNewCapacity(cap);
                setValue("capacidade", cap, { shouldValidate: true });
              }}
              idPrefix="edit"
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
              onNext={() => void goToPortasFromDados()}
              nextLabel="Próximo: portas"
              busy={checking}
              busyLabel="Conferindo se a CTO já existe…"
            />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <AtendimentoBlock
              control={novaControl}
              register={novaRegister}
              errors={novaErrors}
              tecnicos={tecnicos}
              atual={{
                contrato: watch("contrato") ?? "",
                tecnico: watch("tecnico_campo") ?? "",
                rua: watch("rua") ?? "",
                capacidade,
              }}
              antes={antesAtendimento}
              onCapacidadeChange={(cap) => {
                if (cap !== getValues("capacidade")) syncPortasForNewCapacity(cap);
                setValue("capacidade", cap, { shouldValidate: true });
              }}
            />
            <div className="h-4" aria-hidden />
            <PortasEditor
              portas={portas}
              errors={errors.portas as PortaErrors | undefined}
              onSetStatus={setStatus}
              onSetContrato={setContrato}
              original={original}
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
              busy={checking}
              busyLabel="Conferindo se a CTO já existe…"
            />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <CtoConferirStep
              values={getValues()}
              register={novaRegister}
              errors={novaErrors}
              original={original}
              antesAtendimento={antesAtendimento}
              idPrefix="edit"
            />
            <StepFooter
              step={3}
              total={3}
              label={STEPS[2]!}
              onBack={() => goTo(2)}
              submit
              nextLabel="Salvar clean up de hoje"
              busy={submitting}
              busyLabel="Salvando…"
            />
          </>
        ) : null}
      </form>

      <CtoTecnicoMessageDialog
        getValues={getValues}
        open={tecnicoDialogOpen}
        onOpenChange={setTecnicoDialogOpen}
      />
    </div>
  );
}
