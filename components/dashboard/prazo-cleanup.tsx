"use client";

import { Check, Copy, Hourglass, Loader2, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { buildAvisoPrazoMessage } from "@/lib/cto/fetch-cto-message-client";
import { PRAZO_CLEANUP_DIAS, prazoCleanup, type PrazoCleanup } from "@/lib/cto/prazo-cleanup";
import { PRAZO_STATUS } from "@/lib/status/catalog";
import { cn } from "@/lib/utils";

/** Copia a mensagem do técnico com o aviso de prazo em cima. */
function useCopiarAviso(ctoId: string, prazo: PrazoCleanup | null) {
  const [estado, setEstado] = useState<"idle" | "copiando" | "copiado">("idle");
  async function copiar() {
    if (!prazo || estado === "copiando") return;
    setEstado("copiando");
    // A mensagem é lida do banco; o pedido de cópia sai já no clique (Safari/iPhone exigem isso).
    const textoPromise = buildAvisoPrazoMessage(ctoId, prazo);
    let erroLeitura: unknown = null;
    textoPromise.catch((e) => {
      erroLeitura = e;
    });
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/plain": textoPromise.then((t) => new Blob([t], { type: "text/plain" })),
          }),
        ]);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(await textoPromise);
      } else {
        throw new Error("SEM_CLIPBOARD");
      }
      setEstado("copiado");
      toast.success("Aviso copiado. Cole na conversa com quem pediu o clean up.");
      window.setTimeout(() => setEstado("idle"), 2000);
    } catch (e) {
      setEstado("idle");
      const leitura = erroLeitura ?? (e instanceof Error && e.message === "PORTAS_INCOMPLETAS" ? e : null);
      if (leitura instanceof Error && leitura.message === "PORTAS_INCOMPLETAS") {
        toast.error("Esta CTO está com portas incompletas. Peça ao administrador para corrigir antes.");
      } else if (leitura) {
        toast.error("Não foi possível ler a CTO para montar o aviso. Confira a internet e tente de novo.");
      } else {
        toast.error("O navegador não deixou copiar. Abra a CTO e use “Mensagem para o técnico”.");
      }
    }
  }
  return { estado, copiar };
}

function CopiarAvisoButton({
  estado,
  onClick,
  className,
  compact = false,
  ctoLabel,
}: {
  estado: "idle" | "copiando" | "copiado";
  onClick: () => void;
  className?: string;
  compact?: boolean;
  /** Para o leitor de tela saber de qual CTO é o aviso. */
  ctoLabel?: string;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={cn("rounded-full", className)}
      onClick={onClick}
      disabled={estado === "copiando"}
      aria-label={ctoLabel ? `Copiar aviso da CTO ${ctoLabel}` : compact ? "Copiar aviso para o WhatsApp" : undefined}
      title="Copia a mensagem do técnico com o aviso de que ainda não pode ser refeito"
    >
      {estado === "copiando" ? (
        <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden />
      ) : estado === "copiado" ? (
        <Check aria-hidden />
      ) : (
        <Copy aria-hidden />
      )}
      {compact ? null : estado === "copiado" ? "Copiado" : "Copiar aviso"}
    </Button>
  );
}

/** Coluna "Prazo" da tabela: selo "Feito há N dias" + copiar aviso, só para clean ups com menos de 30 dias. */
export function PrazoCell({
  ctoId,
  ultimoCleanup,
  identificacao,
}: {
  ctoId: string;
  ultimoCleanup: string | null;
  identificacao: string;
}) {
  const prazo = prazoCleanup(ultimoCleanup);
  const { estado, copiar } = useCopiarAviso(ctoId, prazo);
  if (!prazo?.dentroDoPrazo) return null;
  return (
    <span className="flex items-center gap-1">
      <StatusBadge
        entry={PRAZO_STATUS}
        title={`Clean up feito em ${prazo.feitoEm}. Pode ser refeito a partir de ${prazo.liberaEm}.`}
      >
        {prazo.rotulo}
      </StatusBadge>
      <span className="sr-only">
        Clean up feito em {prazo.feitoEm}. Pode ser refeito a partir de {prazo.liberaEm}.
      </span>
      <CopiarAvisoButton
        estado={estado}
        onClick={() => void copiar()}
        className="size-6 p-0"
        compact
        ctoLabel={identificacao}
      />
    </span>
  );
}

/**
 * Botão "Atualizar" da tabela. Com clean up de menos de 30 dias, antes avisa
 * (o Pedro escolheu "só avisar": dá para continuar, por exemplo para corrigir um erro).
 */
export function AtualizarCtoAction({
  ctoId,
  identificacao,
  ultimoCleanup,
}: {
  ctoId: string;
  identificacao: string;
  ultimoCleanup: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const prazo = prazoCleanup(ultimoCleanup);
  const { estado, copiar } = useCopiarAviso(ctoId, prazo);
  const href = `/dashboard/cto/${ctoId}`;
  const className = cn(
    buttonVariants({ variant: "outline", size: "sm" }),
    "inline-flex shrink-0 gap-1.5 whitespace-nowrap rounded-full no-underline",
  );
  const label = (
    <>
      <RefreshCw className="size-3.5 shrink-0" aria-hidden />
      <span className="hidden sm:inline">Atualizar</span>
    </>
  );

  if (!prazo?.dentroDoPrazo) {
    return (
      <Link href={href} className={className} aria-label={`Atualizar auditoria da CTO ${identificacao}`}>
        {label}
      </Link>
    );
  }

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`Atualizar auditoria da CTO ${identificacao} (clean up feito há menos de ${PRAZO_CLEANUP_DIAS} dias)`}
      >
        {label}
      </button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Este clean up ainda não pode ser refeito</AlertDialogTitle>
            <AlertDialogDescription>
              A CTO {identificacao} teve clean up {prazo.dias === 0 ? "hoje" : prazo.dias === 1 ? "ontem" : `há ${prazo.dias} dias`} (em{" "}
              {prazo.feitoEm}). Um novo clean up só a partir de {prazo.liberaEm}. Copie o aviso para
              responder a quem pediu, ou continue só se for para corrigir algo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:justify-between">
            <CopiarAvisoButton estado={estado} onClick={() => void copiar()} />
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <AlertDialogCancel>Voltar</AlertDialogCancel>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setOpen(false);
                  router.push(href);
                }}
              >
                Continuar mesmo assim
              </Button>
            </div>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/**
 * Faixa na tela da CTO quando o clean up tem menos de 30 dias. Não aparece logo depois de
 * salvar uma CTO nova: a escolha é guardada na primeira vez que a tela abre (a URL perde o
 * `?mensagem=1` logo em seguida, mas este estado continua).
 */
export function PrazoBanner({
  ultimoCleanup,
  acabouDeSalvar,
}: {
  ultimoCleanup: string | null;
  acabouDeSalvar: boolean;
}) {
  const [esconder] = useState(acabouDeSalvar);
  const prazo = prazoCleanup(ultimoCleanup);
  if (esconder || !prazo?.dentroDoPrazo) return null;
  const quando = prazo.dias === 0 ? "hoje" : prazo.dias === 1 ? "ontem" : `há ${prazo.dias} dias`;
  return (
    <div className="flex gap-3 rounded-2xl border border-sky-500/40 bg-card px-4 py-3 shadow-sm" role="status">
      <Hourglass className="mt-0.5 size-4 shrink-0 text-sky-700 dark:text-sky-300" aria-hidden />
      <div className="text-sm">
        <p className="font-medium">Este clean up foi feito {quando} e ainda não pode ser refeito.</p>
        <p className="text-muted-foreground">
          Um novo clean up só a partir de {prazo.liberaEm}. Salve agora só se for para corrigir algo. O
          aviso para mandar a quem pediu fica em “Copiar aviso”, na lista de CTOs.
        </p>
      </div>
    </div>
  );
}
