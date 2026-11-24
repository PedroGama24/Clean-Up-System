import { type CadastroCtoRow } from "@/components/dashboard/cto-data-table";
import { ErrorNotice } from "@/components/ui/error-notice";
import { DashboardCtoSection } from "@/components/dashboard/dashboard-cto-section";
import {
  fetchAllDashboardCtos,
  fetchCtoIdsMatchingQuery,
  type SearchCtoIdsResult,
} from "@/lib/cto/fetch-dashboard-ctos";
import { createClient } from "@/lib/supabase/server";
import { fetchTecnicoNomes } from "@/lib/tecnicos/queries";

export type DashboardSearchParams = {
  q?: string;
  cidade?: string;
  tecnico?: string;
  bko?: string;
};

/**
 * Busca geral (`q`) chamada pelo navegador quando a pessoa aperta Enter.
 * Só devolve os IDs que batem; a lista completa já está no navegador.
 * O pedido passa pelo middleware (login + aprovação) e pelo RLS, como qualquer página do painel.
 */
async function searchCtoIdsAction(q: string): Promise<SearchCtoIdsResult> {
  "use server";
  try {
    const supabase = await createClient();
    return { ids: await fetchCtoIdsMatchingQuery(supabase, String(q ?? "")) };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erro desconhecido" };
  }
}

function retryHref(sp: DashboardSearchParams): string {
  const qs = new URLSearchParams();
  for (const key of ["q", "cidade", "tecnico", "bko"] as const) {
    const value = sp[key];
    if (value) qs.set(key, value);
  }
  const s = qs.toString();
  return s ? `/dashboard?${s}` : "/dashboard";
}

/**
 * Carrega a base inteira de CTOs uma vez (paginando de 1.000 em 1.000). Cidade, técnico e BKO
 * filtram no navegador, sem voltar ao servidor. Só a busca `q` consulta o servidor (para achar
 * também contratos dos lotes), e aqui apenas na primeira carga, se o link já vier com `q`.
 */
export async function CtoTableSection({
  searchParams = {},
}: {
  searchParams?: DashboardSearchParams;
}) {
  const supabase = await createClient();
  const initialQ = searchParams.q?.trim() ?? "";

  try {
    const [{ rows, distinctBkos }, tecnicos, initialIds] = await Promise.all([
      fetchAllDashboardCtos(supabase),
      fetchTecnicoNomes(supabase),
      initialQ ? fetchCtoIdsMatchingQuery(supabase, initialQ) : Promise.resolve(null),
    ]);

    return (
      <DashboardCtoSection
        // Se o servidor mandar outra busca (ex.: um link com ?q=), começa do zero com ela.
        key={initialQ}
        data={rows as CadastroCtoRow[]}
        distinctBkos={distinctBkos}
        tecnicos={tecnicos}
        initialSearch={{ q: initialQ, ids: initialIds }}
        searchAction={searchCtoIdsAction}
      />
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erro desconhecido";
    return (
      <ErrorNotice
        title="Não foi possível carregar as CTOs."
        detail={message}
        retryHref={retryHref(searchParams)}
      />
    );
  }
}
