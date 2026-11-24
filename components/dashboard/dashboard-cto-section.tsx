"use client";

import { ListFilter, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { CtoDataTable, type CadastroCtoRow } from "@/components/dashboard/cto-data-table";
import { Button } from "@/components/ui/button";
import { StatusDot } from "@/components/ui/status-badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { computeDashboardMetrics } from "@/lib/cto/compute-dashboard-metrics";
import { isCtoCritica, OCUPACAO_STATUS } from "@/lib/status/catalog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { CTO_CIDADES } from "@/lib/constants/cto-cidades";
import { cn } from "@/lib/utils";

/** Valor interno do item “sem filtro”; o rótulo exibido é sempre “Todas”/“Todos”. */
const ALL = "__all__";

function FacetTriggerLabel({
  value,
  emptyLabel,
}: {
  value: string;
  emptyLabel: string;
}) {
  return (
    <span
      data-slot="select-value"
      className={cn(
        "line-clamp-1 flex flex-1 text-left",
        !value && "text-muted-foreground",
      )}
    >
      {value || emptyLabel}
    </span>
  );
}

type QuickFilter = "none" | "criticas";

let filtersOpenMemory = false;

type DashboardCtoSectionProps = {
  data: CadastroCtoRow[];
  distinctBkos: string[];
  /** Nomes de técnicos para o filtro (origem dinâmica em `tecnicos.nome`). */
  tecnicos: string[];
};

function useFilterQuery() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  function pushFilters(next: Record<string, string | undefined | null>) {
    const sp = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value == null || String(value).trim() === "") {
        sp.delete(key);
      } else {
        sp.set(key, String(value).trim());
      }
    }
    const qs = sp.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname);
    });
  }

  return { searchParams, pushFilters, pending };
}

export function DashboardCtoSection({
  data,
  distinctBkos,
  tecnicos,
}: DashboardCtoSectionProps) {
  const { searchParams, pushFilters, pending } = useFilterQuery();
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("none");
  const [tableSortResetKey, setTableSortResetKey] = useState(0);
  // A lista recarrega (e este componente remonta) a cada filtro escolhido: lembrar se o painel
  // de Filtros estava aberto para ele não fechar no meio da escolha.
  const [filtersOpen, setFiltersOpenState] = useState(() => filtersOpenMemory);
  function setFiltersOpen(next: boolean | ((prev: boolean) => boolean)) {
    setFiltersOpenState((prev) => {
      const value = typeof next === "function" ? next(prev) : next;
      filtersOpenMemory = value;
      return value;
    });
  }

  const q = searchParams.get("q") ?? "";
  const cidade = searchParams.get("cidade") ?? "";
  const tecnico = searchParams.get("tecnico") ?? "";
  const bko = searchParams.get("bko") ?? "";

  const filtered = useMemo(() => {
    if (quickFilter === "criticas") {
      return data.filter((row) => isCtoCritica(row.vagas_atuais));
    }
    return data;
  }, [data, quickFilter]);

  const metrics = useMemo(() => computeDashboardMetrics(filtered), [filtered]);

  const facetCount = [cidade, tecnico, bko].filter((v) => v !== "").length;
  const criticasOn = quickFilter === "criticas";
  const hasActiveFilters = q.trim() !== "" || facetCount > 0 || criticasOn;

  function clearAllFilters() {
    setQuickFilter("none");
    setTableSortResetKey((k) => k + 1);
    pushFilters({ q: undefined, cidade: undefined, tecnico: undefined, bko: undefined });
  }

  function toggleCriticasFilter() {
    setQuickFilter((prev) => (prev === "criticas" ? "none" : "criticas"));
  }

  const chips: { key: string; label: string; onRemove: () => void }[] = [];
  if (q.trim()) chips.push({ key: "q", label: `Busca: “${q.trim()}”`, onRemove: () => pushFilters({ q: undefined }) });
  if (cidade) chips.push({ key: "cidade", label: `Cidade: ${cidade}`, onRemove: () => pushFilters({ cidade: undefined }) });
  if (tecnico) chips.push({ key: "tecnico", label: `Técnico: ${tecnico}`, onRemove: () => pushFilters({ tecnico: undefined }) });
  if (bko) chips.push({ key: "bko", label: `BKO: ${bko}`, onRemove: () => pushFilters({ bko: undefined }) });
  if (criticasOn) chips.push({ key: "criticas", label: "Só críticas", onRemove: () => setQuickFilter("none") });

  const nf = new Intl.NumberFormat("pt-BR");
  const critica = OCUPACAO_STATUS.critica;

  return (
    <div className="space-y-5">
      {/* Números do momento (seguem os filtros ligados). Só "CTOs críticas" filtra a lista. */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard label="CTOs auditadas" value={nf.format(metrics.totalCtos)} hint="Caixas na lista" />
        <MetricCard label="Vagas livres" value={nf.format(metrics.totalVagasLivres)} hint="Portas com status Livre" />
        <button
          type="button"
          onClick={toggleCriticasFilter}
          aria-pressed={criticasOn}
          title={`${critica.meaning} ${critica.todo ?? ""}`}
          className={cn(
            "rounded-2xl border bg-card p-4 text-left shadow-sm outline-none transition-[box-shadow,border-color] duration-150",
            "hover:border-warning/60 focus-visible:ring-3 focus-visible:ring-ring/50",
            criticasOn && "border-warning ring-2 ring-warning/40",
          )}
        >
          <span className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground text-sm">CTOs críticas</span>
            <StatusDot entry={critica} />
          </span>
          <span className="mt-2 block font-semibold text-3xl tabular-nums tracking-tight">
            {nf.format(metrics.criticas)}
          </span>
          <span className="mt-1 block text-muted-foreground text-xs">
            {criticasOn ? "Mostrando só as críticas · clique para ver todas" : "0 ou 1 vaga livre · clique para ver só elas"}
          </span>
        </button>
        <MetricCard label="Portas na rede" value={nf.format(metrics.totalPortas)} hint="Capacidade somada das CTOs" />
      </div>

      {/* Busca sempre à vista + Filtros recolhidos. */}
      <div className="rounded-2xl border bg-card p-3 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <form
            role="search"
            className="relative flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const raw = String(fd.get("q") ?? "");
              pushFilters({ q: raw.trim() === "" ? undefined : raw });
            }}
          >
            <Label htmlFor="cto-search" className="sr-only">
              Buscar CTO
            </Label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              id="cto-search"
              name="q"
              key={q}
              defaultValue={q}
              type="search"
              placeholder="Buscar por identificação, contrato, bairro ou rua… (Enter)"
              autoComplete="off"
              className="h-9 rounded-full pl-9"
            />
          </form>
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-full px-4"
            aria-expanded={filtersOpen}
            aria-controls="cto-filtros"
            onClick={() => setFiltersOpen((o) => !o)}
          >
            <ListFilter aria-hidden />
            Filtros
            {facetCount > 0 ? (
              <span className="ml-0.5 inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-primary-foreground text-xs tabular-nums">
                {facetCount}
              </span>
            ) : null}
          </Button>
        </div>

        <div
          id="cto-filtros"
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
            filtersOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
          )}
          inert={!filtersOpen}
        >
          <div className="overflow-hidden">
            <div className="grid gap-3 px-1 pt-3 pb-1 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="filter-cidade">Cidade</Label>
                <Select
                  value={cidade || ALL}
                  onValueChange={(v) => pushFilters({ cidade: v === ALL ? undefined : v })}
                  disabled={pending}
                >
                  <SelectTrigger id="filter-cidade" className="h-8 w-full" size="default">
                    <FacetTriggerLabel value={cidade} emptyLabel="Todas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>Todas</SelectItem>
                    {CTO_CIDADES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="filter-tecnico">Técnico</Label>
                <Select
                  value={tecnico || ALL}
                  onValueChange={(v) => pushFilters({ tecnico: v === ALL ? undefined : v })}
                  disabled={pending}
                >
                  <SelectTrigger id="filter-tecnico" className="h-8 w-full" size="default">
                    <FacetTriggerLabel value={tecnico} emptyLabel="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>Todos</SelectItem>
                    {(tecnico && !tecnicos.includes(tecnico) ? [tecnico, ...tecnicos] : tecnicos).map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="filter-bko">BKO</Label>
                <Select
                  value={bko || ALL}
                  onValueChange={(v) => pushFilters({ bko: v === ALL ? undefined : v })}
                  disabled={pending}
                >
                  <SelectTrigger id="filter-bko" className="h-8 w-full" size="default">
                    <FacetTriggerLabel value={bko} emptyLabel="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>Todos</SelectItem>
                    {distinctBkos.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>

        {chips.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 px-1 pt-3">
            {chips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex max-w-full items-center gap-1 rounded-full bg-muted py-0.5 pr-1 pl-2.5 text-xs"
              >
                <span className="truncate">{chip.label}</span>
                <button
                  type="button"
                  onClick={chip.onRemove}
                  disabled={pending}
                  className="inline-flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={`Tirar filtro ${chip.label}`}
                >
                  <X className="size-3" aria-hidden />
                </button>
              </span>
            ))}
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-6 px-1"
              onClick={clearAllFilters}
              disabled={pending}
            >
              Limpar filtros
            </Button>
          </div>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-sm" aria-busy={pending}>
        <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5 text-muted-foreground text-sm">
          <span aria-live="polite">
            {pending
              ? "Atualizando…"
              : `${nf.format(filtered.length)} ${filtered.length === 1 ? "CTO" : "CTOs"}${hasActiveFilters ? " com os filtros ligados" : ""}`}
          </span>
        </div>
        {filtered.length === 0 && hasActiveFilters ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm">Nenhuma CTO com esses filtros.</p>
            <Button type="button" variant="link" size="sm" className="mt-1" onClick={clearAllFilters}>
              Limpar filtros
            </Button>
          </div>
        ) : (
          <CtoDataTable data={filtered} showRowActions sortResetKey={tableSortResetKey} />
        )}
      </div>
    </div>
  );
}

function MetricCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm">
      <p className="text-muted-foreground text-sm">{label}</p>
      <p className="mt-2 font-semibold text-3xl tabular-nums tracking-tight">{value}</p>
      <p className="mt-1 text-muted-foreground text-xs">{hint}</p>
    </div>
  );
}
