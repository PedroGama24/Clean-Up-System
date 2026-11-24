import { Skeleton } from "@/components/ui/skeleton";

export function CtoTableSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-busy="true" aria-label="Carregando CTOs…">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[6.5rem] rounded-2xl bg-card" />
        ))}
      </div>
      <Skeleton className="h-11 rounded-2xl bg-card" />
      <div className="space-y-3 rounded-2xl border bg-card p-4 shadow-sm">
        {Array.from({ length: 6 }).map((_, r) => (
          <Skeleton key={r} className="h-9" />
        ))}
      </div>
    </div>
  );
}
