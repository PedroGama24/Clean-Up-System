import type { SupabaseClient } from "@supabase/supabase-js";

export type DashboardCtoFilters = {
  q?: string;
  cidade?: string;
  tecnico?: string;
  bko?: string;
};

/** Resposta da busca geral feita pelo navegador (Server Action). */
export type SearchCtoIdsResult = { ids: string[] } | { error: string };

const SELECT_COLUMNS =
  "id, cidade, bairro, rua, identificacao_cto, contrato, tecnico_campo, bko_nome, olt, slot, pon, capacidade, ultimo_cleanup, vagas_atuais";

/** O PostgREST do Supabase devolve no máximo 1.000 linhas por pedido (padrão). */
const PAGE_SIZE = 1000;

type PageResult<T> = {
  data: T[] | null;
  error: { message: string } | null;
  count?: number | null;
};

/**
 * Busca TODAS as linhas de uma consulta, página a página com `.range()`.
 * A primeira página traz também o total (`count: "exact"`); as demais vão em paralelo.
 * Se o servidor tiver um teto menor que PAGE_SIZE, o tamanho da página se ajusta ao que veio.
 * `build` precisa ter uma ordem estável (com desempate por `id`) para a paginação não pular linhas.
 */
export async function fetchAllPages<T>(
  build: (withCount: boolean) => {
    range: (from: number, to: number) => PromiseLike<PageResult<T>>;
  },
): Promise<T[]> {
  const first = await build(true).range(0, PAGE_SIZE - 1);
  if (first.error) throw new Error(first.error.message);
  const rows = [...(first.data ?? [])];
  const total = first.count ?? null;
  const pageSize = rows.length;

  if (total == null) {
    // Sem total: segue lendo em sequência até vir uma página incompleta.
    let last = rows.length;
    while (last === PAGE_SIZE) {
      const page = await build(false).range(rows.length, rows.length + PAGE_SIZE - 1);
      if (page.error) throw new Error(page.error.message);
      last = page.data?.length ?? 0;
      rows.push(...(page.data ?? []));
    }
    return rows;
  }

  if (rows.length >= total || pageSize === 0) return rows;

  const starts: number[] = [];
  for (let from = pageSize; from < total; from += pageSize) starts.push(from);
  const pages = await Promise.all(
    starts.map((from) => build(false).range(from, from + pageSize - 1)),
  );
  for (const page of pages) {
    if (page.error) throw new Error(page.error.message);
    rows.push(...(page.data ?? []));
  }
  return rows;
}

/** Nomes de BKO distintos (sem vazios), em ordem alfabética pt-BR. Mesma regra de antes. */
export function distinctBkosFromRows(rows: { bko_nome: string | null }[]): string[] {
  return [
    ...new Set(
      rows.map((r) => r.bko_nome?.trim()).filter((v): v is string => Boolean(v)),
    ),
  ].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

/**
 * IDs das CTOs que batem com a busca geral (`q`): identificação CTO OU contrato da
 * operação (cabeçalho) OU bairro OU rua OU contrato em lotes_cto. Mesmo `ILIKE %q%`
 * de sempre, agora com as 5 consultas em paralelo e sem o teto de 1.000 linhas.
 */
export async function fetchCtoIdsMatchingQuery(
  supabase: SupabaseClient,
  rawQ: string,
): Promise<string[]> {
  const q = rawQ.trim();
  if (!q) return [];
  const like = `%${q}%`;

  const byColumn = (column: string) =>
    fetchAllPages<{ id: string }>((withCount) =>
      supabase
        .from("cadastro_cto")
        .select("id", withCount ? { count: "exact" } : undefined)
        .ilike(column, like)
        .order("id", { ascending: true }),
    );

  const results = await Promise.all([
    byColumn("identificacao_cto"),
    byColumn("contrato"),
    byColumn("bairro"),
    byColumn("rua"),
    fetchAllPages<{ cto_id: string | null; id: string }>((withCount) =>
      supabase
        .from("lotes_cto")
        .select("id, cto_id", withCount ? { count: "exact" } : undefined)
        .ilike("contrato", like)
        .order("id", { ascending: true }),
    ),
  ]);

  const ids = new Set<string>();
  for (const r of results[0]) if (r.id) ids.add(r.id);
  for (const r of results[1]) if (r.id) ids.add(r.id);
  for (const r of results[2]) if (r.id) ids.add(r.id);
  for (const r of results[3]) if (r.id) ids.add(r.id);
  for (const r of results[4]) if (r.cto_id) ids.add(r.cto_id);
  return [...ids];
}

/** Todas as CTOs do painel (sem filtro), em ordem de identificação. */
export async function fetchAllDashboardCtos(
  supabase: SupabaseClient,
): Promise<{ rows: unknown[]; distinctBkos: string[] }> {
  const rows = await fetchAllPages<{ bko_nome: string | null }>((withCount) =>
    supabase
      .from("cadastro_cto")
      .select(SELECT_COLUMNS, withCount ? { count: "exact" } : undefined)
      .order("identificacao_cto", { ascending: true })
      .order("id", { ascending: true }),
  );
  return { rows, distinctBkos: distinctBkosFromRows(rows) };
}

type FilterableRow = {
  id: string;
  cidade: string | null;
  tecnico_campo: string | null;
  bko_nome: string | null;
};

/**
 * Aplica os filtros do painel numa lista já carregada. Equivale ao que o servidor fazia:
 * `q` → só os IDs que bateram na busca; cidade/técnico/BKO → igualdade exata (valor com trim).
 * `matchingIds` é `null` quando não há busca.
 */
export function applyDashboardFilters<T extends FilterableRow>(
  rows: T[],
  filters: Omit<DashboardCtoFilters, "q">,
  matchingIds: ReadonlySet<string> | null,
): T[] {
  const cidade = filters.cidade?.trim() ?? "";
  const tecnico = filters.tecnico?.trim() ?? "";
  const bko = filters.bko?.trim() ?? "";
  if (!matchingIds && !cidade && !tecnico && !bko) return rows;
  return rows.filter(
    (r) =>
      (!matchingIds || matchingIds.has(r.id)) &&
      (!cidade || r.cidade === cidade) &&
      (!tecnico || r.tecnico_campo === tecnico) &&
      (!bko || r.bko_nome === bko),
  );
}
