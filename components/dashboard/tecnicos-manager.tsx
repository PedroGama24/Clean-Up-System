"use client";

import { LoaderCircle, Plus, Search, Trash2, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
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
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createTecnico, deleteTecnico } from "@/lib/tecnicos/actions";
import type { Tecnico } from "@/lib/tecnicos/queries";

/** "João" acha "joao": compara sem acento e sem maiúscula. */
function semAcento(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  const primeira = partes[0]?.[0] ?? "?";
  const ultima = partes.length > 1 ? (partes[partes.length - 1]?.[0] ?? "") : "";
  return (primeira + ultima).toUpperCase();
}

type TecnicosManagerProps = {
  tecnicos: Tecnico[];
};

export function TecnicosManager({ tecnicos }: TecnicosManagerProps) {
  const router = useRouter();

  const [createOpen, setCreateOpen] = useState(false);
  const [nome, setNome] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [toDelete, setToDelete] = useState<Tecnico | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [busca, setBusca] = useState("");
  const visiveis = useMemo(() => {
    const q = semAcento(busca.trim());
    return q ? tecnicos.filter((t) => semAcento(t.nome).includes(q)) : tecnicos;
  }, [busca, tecnicos]);

  const nomesExistentes = useMemo(
    () => new Set(tecnicos.map((t) => t.nome.trim().toLowerCase())),
    [tecnicos],
  );

  function resetCreate() {
    setNome("");
    setCreateError(null);
    setCreating(false);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const nomeNormalizado = nome.trim();

    if (!nomeNormalizado) {
      setCreateError("Informe o nome do técnico.");
      return;
    }
    if (nomesExistentes.has(nomeNormalizado.toLowerCase())) {
      setCreateError("Já existe um técnico com esse nome.");
      return;
    }

    setCreating(true);
    setCreateError(null);
    try {
      const result = await createTecnico(nomeNormalizado);
      if ("error" in result) {
        setCreateError(result.error);
        toast.error(result.error);
        return;
      }
      toast.success(`Técnico ${nomeNormalizado} cadastrado.`);
      setBusca("");
      setCreateOpen(false);
      resetCreate();
      router.refresh();
    } catch {
      const msg = "Não foi possível cadastrar o técnico. Tente de novo.";
      setCreateError(msg);
      toast.error(msg);
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const result = await deleteTecnico(toDelete.id);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(`Técnico ${toDelete.nome} excluído.`);
      setToDelete(null);
      router.refresh();
    } catch {
      toast.error("Não foi possível excluir o técnico. Tente de novo.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Label htmlFor="tecnico-busca" className="sr-only">
            Procurar técnico
          </Label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id="tecnico-busca"
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Procurar pelo nome…"
            autoComplete="off"
            className="h-9 rounded-full bg-card pl-9"
          />
        </div>
        <Button
          type="button"
          className="h-9 rounded-full px-4"
          onClick={() => {
            resetCreate();
            setCreateOpen(true);
          }}
        >
          <Plus aria-hidden />
          Novo técnico
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="border-b px-4 py-2.5 text-muted-foreground text-sm" aria-live="polite">
          {busca.trim()
            ? `${visiveis.length} de ${tecnicos.length} ${tecnicos.length === 1 ? "técnico" : "técnicos"}`
            : `${tecnicos.length} ${tecnicos.length === 1 ? "técnico cadastrado" : "técnicos cadastrados"}`}
        </div>
        {tecnicos.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
            <Users className="size-6 text-muted-foreground" aria-hidden />
            <p className="text-sm">Nenhum técnico cadastrado ainda.</p>
            <p className="text-muted-foreground text-sm">
              Clique em <span className="font-medium text-foreground">Novo técnico</span> para
              adicionar o primeiro.
            </p>
          </div>
        ) : visiveis.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm">Nenhum técnico com esse nome.</p>
            <Button type="button" variant="link" size="sm" onClick={() => setBusca("")}>
              Limpar busca
            </Button>
          </div>
        ) : (
          <ul className="divide-y">
            {visiveis.map((tecnico) => (
              <li key={tecnico.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="flex min-w-0 flex-1 items-center gap-3">
                  <span
                    aria-hidden
                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted font-medium text-xs"
                  >
                    {iniciais(tecnico.nome)}
                  </span>
                  <span className="min-w-0 break-words font-medium text-sm [overflow-wrap:anywhere]">{tecnico.nome}</span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setToDelete(tecnico)}
                  aria-label={`Excluir técnico ${tecnico.nome}`}
                  title="Excluir técnico"
                >
                  <Trash2 aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) resetCreate();
        }}
      >
        <DialogContent showCloseButton>
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle>Novo técnico</DialogTitle>
              <DialogDescription>
                Cadastre um técnico de campo. O nome ficará disponível nos
                formulários e filtros de CTO.
              </DialogDescription>
            </DialogHeader>

            <Field data-invalid={!!createError} className="py-4">
              <FieldLabel htmlFor="novo-tecnico-nome">Nome</FieldLabel>
              <Input
                id="novo-tecnico-nome"
                value={nome}
                autoComplete="off"
                autoFocus
                placeholder="Nome completo do técnico"
                aria-invalid={!!createError || undefined}
                disabled={creating}
                onChange={(e) => {
                  setNome(e.target.value);
                  if (createError) setCreateError(null);
                }}
              />
              {createError ? (
                <FieldError errors={[{ message: createError }]} />
              ) : null}
            </Field>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
                disabled={creating}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={creating}>
                {creating ? (
                  <>
                    <LoaderCircle className="animate-spin" aria-hidden />
                    Salvando…
                  </>
                ) : (
                  "Salvar"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={toDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {toDelete?.nome}?</AlertDialogTitle>
            <AlertDialogDescription>
              O nome sai da lista de técnicos e não aparece mais para escolher no Novo clean up.
              As CTOs que já têm esse técnico continuam com o nome salvo. Não dá para desfazer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? (
                <>
                  <LoaderCircle className="animate-spin" aria-hidden />
                  Excluindo…
                </>
              ) : (
                "Excluir técnico"
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
