import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { NovaCtoForm } from "@/components/dashboard/nova-cto-form";
import { createClient } from "@/lib/supabase/server";
import { fetchTecnicoNomes } from "@/lib/tecnicos/queries";

export default async function NovaCtoPage() {
  const supabase = await createClient();
  let tecnicos: string[] = [];
  try {
    tecnicos = await fetchTecnicoNomes(supabase);
  } catch {
    tecnicos = [];
  }

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1 rounded-md text-muted-foreground text-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          CTOs
        </Link>
        <h1 className="mt-1 text-2xl text-foreground sm:text-3xl">Novo clean up</h1>
        <p className="mt-1 text-muted-foreground text-sm">
          Cadastre a caixa, marque cada porta e salve. Depois você copia a mensagem para o técnico.
        </p>
      </div>

      <NovaCtoForm tecnicos={tecnicos} />
    </div>
  );
}
