import { type CadastroCtoRow } from "@/components/dashboard/cto-data-table";
import { ErrorNotice } from "@/components/ui/error-notice";
import { DashboardCtoSection } from "@/components/dashboard/dashboard-cto-section";
import { fetchDashboardCtos } from "@/lib/cto/fetch-dashboard-ctos";
import { createClient } from "@/lib/supabase/server";
import { fetchTecnicoNomes } from "@/lib/tecnicos/queries";

export type DashboardSearchParams = {
  q?: string;
  cidade?: string;
  tecnico?: string;
  bko?: string;
};

function retryHref(sp: DashboardSearchParams): string {
  const qs = new URLSearchParams();
  for (const key of ["q", "cidade", "tecnico", "bko"] as const) {
    const value = sp[key];
    if (value) qs.set(key, value);
  }
  const s = qs.toString();
  return s ? `/dashboard?${s}` : "/dashboard";
}

export async function CtoTableSection({
  searchParams = {},
}: {
  searchParams?: DashboardSearchParams;
}) {
  const supabase = await createClient();

  try {
    const [{ rows, distinctBkos }, tecnicos] = await Promise.all([
      fetchDashboardCtos(supabase, {
        q: searchParams.q,
        cidade: searchParams.cidade,
        tecnico: searchParams.tecnico,
        bko: searchParams.bko,
      }),
      fetchTecnicoNomes(supabase),
    ]);

    return (
      <DashboardCtoSection
        data={rows as CadastroCtoRow[]}
        distinctBkos={distinctBkos}
        tecnicos={tecnicos}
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
