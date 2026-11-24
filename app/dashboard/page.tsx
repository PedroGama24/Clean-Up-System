import { Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { CtoTableSection } from "@/app/dashboard/cto-table-section";
import type { DashboardSearchParams } from "@/app/dashboard/cto-table-section";
import { CtoTableSkeleton } from "@/app/dashboard/cto-table-skeleton";
import { ExportCtosButton } from "@/components/dashboard/export-ctos-button";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PageProps = {
  searchParams: Promise<DashboardSearchParams>;
};

export default async function DashboardPage({ searchParams }: PageProps) {
  const sp = await searchParams;

  return (
    <div className="space-y-5">
      {/* Cabeçalho numa linha: onde estou à esquerda, ações da página à direita. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl text-foreground sm:text-3xl">CTOs</h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Caixas de fibra, vagas livres e último clean up.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <ExportCtosButton />
          <Link
            href="/dashboard/nova-cto"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-9 justify-center rounded-full px-4 shadow-sm",
            )}
          >
            <Plus className="size-4" aria-hidden />
            Novo clean up
          </Link>
        </div>
      </div>

      {/* Sem `key` por filtro: trocar filtro não remonta a lista nem mostra o esqueleto.
          Cidade/técnico/BKO filtram no navegador; só a carga inicial passa por aqui. */}
      <Suspense fallback={<CtoTableSkeleton />}>
        <CtoTableSection searchParams={sp} />
      </Suspense>
    </div>
  );
}
