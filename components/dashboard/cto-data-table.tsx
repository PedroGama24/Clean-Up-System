"use client";

import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AtualizarCtoAction, PrazoCell } from "@/components/dashboard/prazo-cleanup";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDateTimePtBr } from "@/lib/format";
import { ocupacaoDe } from "@/lib/status/catalog";
import { cn } from "@/lib/utils";

export type CadastroCtoRow = {
  id: string;
  cidade: string;
  bairro: string | null;
  rua: string | null;
  identificacao_cto: string;
  contrato: string;
  tecnico_campo: string;
  bko_nome: string | null;
  capacidade: number;
  ultimo_cleanup: string | null;
  vagas_atuais: number;
};

function cycleUltimoCleanupSort(
  column: {
    getIsSorted: () => false | "asc" | "desc";
    toggleSorting: (desc: boolean, isMulti?: boolean) => void;
  },
) {
  const s = column.getIsSorted();
  if (s === "desc") {
    column.toggleSorting(false, false);
  } else {
    column.toggleSorting(true, false);
  }
}

function textOrDash(value: string | null | undefined): string {
  const v = value?.trim() ?? "";
  return v || "—";
}

/** Poucas colunas (Estilo Virtus): a CTO e onde ela fica numa coluna só; a ocupação logo depois. */
const buildBaseColumns = (): ColumnDef<CadastroCtoRow>[] => [
  {
    accessorKey: "identificacao_cto",
    header: "CTO",
    cell: ({ row }) => {
      const { identificacao_cto, cidade, bairro, rua } = row.original;
      const local = [cidade, bairro?.trim(), rua?.trim()].filter(Boolean).join(" · ");
      return (
        <span className="block min-w-[11rem] max-w-[22rem]">
          <span className="block break-words font-medium">{textOrDash(identificacao_cto)}</span>
          <span className="block break-words text-muted-foreground text-xs">{local || "—"}</span>
        </span>
      );
    },
  },
  {
    id: "ocupacao",
    accessorKey: "vagas_atuais",
    header: "Ocupação",
    cell: ({ row }) => {
      const { vagas_atuais, capacidade } = row.original;
      return (
        <span className="flex flex-col items-start gap-1">
          <StatusBadge entry={ocupacaoDe(vagas_atuais)} />
          <span className="text-muted-foreground text-xs tabular-nums">
            {vagas_atuais} de {capacidade} livres
          </span>
        </span>
      );
    },
  },
  {
    accessorKey: "tecnico_campo",
    header: "Técnico",
    cell: ({ getValue }) => (
      <span className="block min-w-[8rem] max-w-[14rem] break-words">
        {textOrDash(getValue() as string)}
      </span>
    ),
  },
  {
    accessorKey: "contrato",
    header: "Contrato",
    cell: ({ getValue }) => (
      <span className="tabular-nums">{textOrDash(getValue() as string | null)}</span>
    ),
  },
  {
    accessorKey: "bko_nome",
    header: "BKO",
    cell: ({ getValue }) => (
      <span className="block min-w-[7rem] max-w-[12rem] break-words">
        {textOrDash(getValue() as string | null)}
      </span>
    ),
  },
  {
    accessorKey: "ultimo_cleanup",
    enableSorting: true,
    sortingFn: (rowA, rowB, columnId) => {
      const a = rowA.getValue(columnId) as string | null | undefined;
      const b = rowB.getValue(columnId) as string | null | undefined;
      const an = a == null || a === "";
      const bn = b == null || b === "";
      if (an && bn) return 0;
      if (an) return 1;
      if (bn) return -1;
      if (a! < b!) return -1;
      if (a! > b!) return 1;
      return 0;
    },
    header: ({ column }) => {
      const sortState = column.getIsSorted();
      return (
        <button
          type="button"
          className="-m-1 flex max-w-full items-center gap-1.5 rounded-md py-0.5 pr-1.5 pl-0 text-left font-medium text-muted-foreground outline-none transition-colors hover:bg-muted/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => cycleUltimoCleanupSort(column)}
          title={
            sortState === "desc"
              ? "Mais recente primeiro · clique para inverter"
              : sortState === "asc"
                ? "Mais antigo primeiro · clique para inverter"
                : "Clique para ordenar"
          }
        >
          <span className="min-w-0 flex-1 whitespace-normal leading-tight break-words">
            Último clean up
          </span>
          {sortState === "desc" ? (
            <ArrowDown className="size-3.5 shrink-0" aria-hidden />
          ) : sortState === "asc" ? (
            <ArrowUp className="size-3.5 shrink-0" aria-hidden />
          ) : (
            <ArrowUpDown
              className="text-muted-foreground/80 size-3.5 shrink-0"
              aria-hidden
            />
          )}
        </button>
      );
    },
    // Data do último clean up e, se faz menos de 30 dias, o selo "Feito há N dias" com o copiar aviso.
    cell: ({ row }) => (
      <span className="flex flex-col items-start gap-1">
        <span className="whitespace-nowrap tabular-nums">
          {formatDateTimePtBr(row.original.ultimo_cleanup)}
        </span>
        <PrazoCell
          ctoId={row.original.id}
          ultimoCleanup={row.original.ultimo_cleanup}
          identificacao={row.original.identificacao_cto}
        />
      </span>
    ),
  },
];

const WRAP_COLUMNS = new Set(["identificacao_cto", "tecnico_campo", "bko_nome"]);

const actionsColumn: ColumnDef<CadastroCtoRow> = {
  id: "actions",
  header: () => (
    <span className="text-muted-foreground whitespace-nowrap">Ações</span>
  ),
  cell: ({ row }) => (
    <AtualizarCtoAction
      ctoId={row.original.id}
      identificacao={row.original.identificacao_cto}
      ultimoCleanup={row.original.ultimo_cleanup}
    />
  ),
  enableSorting: false,
};

type CtoDataTableProps = {
  data: CadastroCtoRow[];
  showRowActions?: boolean;
  sortResetKey?: number;
};

/** Ordenação inicial: último clean up do mais recente (desc) para o mais antigo. */
const DEFAULT_SORTING: SortingState = [{ id: "ultimo_cleanup", desc: true }];

const PAGE = 100;

const stickyActionsColumnClass =
  "[&_thead_th:last-child]:sticky [&_thead_th:last-child]:right-0 [&_thead_th:last-child]:z-20 [&_thead_th:last-child]:border-border/70 [&_thead_th:last-child]:border-l [&_thead_th:last-child]:bg-card [&_thead_th:last-child]:shadow-[-6px_0_10px_-4px_rgba(0,0,0,0.08)] dark:[&_thead_th:last-child]:shadow-[-6px_0_12px_-4px_rgba(0,0,0,0.35)] [&_tbody_td:last-child]:sticky [&_tbody_td:last-child]:right-0 [&_tbody_td:last-child]:z-10 [&_tbody_td:last-child]:border-border/70 [&_tbody_td:last-child]:border-l [&_tbody_td:last-child]:bg-card [&_tbody_td:last-child]:shadow-[-6px_0_10px_-4px_rgba(0,0,0,0.06)] dark:[&_tbody_td:last-child]:bg-card dark:[&_tbody_td:last-child]:shadow-[-6px_0_12px_-4px_rgba(0,0,0,0.35)] [&_tbody_tr:hover_td:last-child]:bg-muted/60";

export function CtoDataTable({
  data,
  showRowActions,
  sortResetKey = 0,
}: CtoDataTableProps) {
  const [sorting, setSorting] = useState<SortingState>(DEFAULT_SORTING);
  // Lista longa: desenha 100 linhas por vez (desenhar 2.000 de uma vez deixava o filtro lento).
  const [visible, setVisible] = useState(PAGE);
  useEffect(() => {
    setVisible(PAGE);
  }, [data, sorting]);

  useEffect(() => {
    setSorting(DEFAULT_SORTING);
  }, [sortResetKey]);

  const columns = useMemo(
    () => (showRowActions ? [...buildBaseColumns(), actionsColumn] : buildBaseColumns()),
    [showRowActions],
  );

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    // Estado da linha (copiado, aviso aberto) fica preso à CTO, não à posição na lista.
    getRowId: (row) => row.id,
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting,
    state: { sorting },
  });

  if (data.length === 0) {
    return (
      <div className="px-6 py-14 text-center">
        <p className="text-sm">Nenhuma CTO cadastrada ainda.</p>
        <p className="mt-1 text-muted-foreground text-sm">
          Comece um{" "}
          <Link href="/dashboard/nova-cto" className="font-medium text-primary-text underline-offset-4 hover:underline">
            novo clean up
          </Link>{" "}
          para registrar a primeira caixa.
        </p>
      </div>
    );
  }

  const total = data.length;
  const restantes = total - visible;
  const nf = new Intl.NumberFormat("pt-BR");

  return (
    <>
    <Table
      className={cn(showRowActions ? stickyActionsColumnClass : undefined)}
    >
      <TableHeader>
        {table.getHeaderGroups().map((hg) => (
          <TableRow key={hg.id}>
            {hg.headers.map((header) => (
              <TableHead
                key={header.id}
                className={cn(
                  WRAP_COLUMNS.has(header.column.id) &&
                    "whitespace-normal",
                )}
              >
                {header.isPlaceholder
                  ? null
                  : flexRender(
                      header.column.columnDef.header,
                      header.getContext(),
                    )}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.slice(0, visible).map((row) => (
          <TableRow key={row.id}>
            {row.getVisibleCells().map((cell) => (
              <TableCell
                key={cell.id}
                className={cn(
                  WRAP_COLUMNS.has(cell.column.id) &&
                    "whitespace-normal",
                )}
              >
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
    {restantes > 0 ? (
      <div className="flex flex-col items-center gap-1 border-t px-4 py-4 sm:flex-row sm:justify-center sm:gap-3">
        <span className="text-muted-foreground text-sm tabular-nums">
          Mostrando {nf.format(Math.min(visible, total))} de {nf.format(total)}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => setVisible((v) => v + PAGE)}
        >
          Mostrar mais {nf.format(Math.min(PAGE, restantes))}
        </Button>
      </div>
    ) : null}
    </>
  );
}
