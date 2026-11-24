import { ErrorNotice } from "@/components/ui/error-notice";
import { TecnicosManager } from "@/components/dashboard/tecnicos-manager";
import { fetchTecnicos } from "@/lib/tecnicos/queries";
import { createClient } from "@/lib/supabase/server";

export default async function TecnicosPage() {
  const supabase = await createClient();

  let tecnicos = [] as Awaited<ReturnType<typeof fetchTecnicos>>;
  let errorMessage: string | null = null;

  try {
    tecnicos = await fetchTecnicos(supabase);
  } catch (e) {
    errorMessage = e instanceof Error ? e.message : "Erro desconhecido";
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl text-foreground sm:text-3xl">Técnicos</h1>
        <p className="mt-1 text-muted-foreground text-sm">
          Os técnicos de campo daqui aparecem no Novo clean up e no filtro do painel.
        </p>
      </div>

      {errorMessage ? (
        <ErrorNotice
          title="Não foi possível carregar os técnicos."
          detail={errorMessage}
          retryHref="/dashboard/tecnicos"
        />
      ) : (
        <TecnicosManager tecnicos={tecnicos} />
      )}
    </div>
  );
}
