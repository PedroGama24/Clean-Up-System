import { Clock } from "lucide-react";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { AuthShell } from "@/components/shell/auth-shell";

export default function PendingApprovalPage() {
  return (
    <AuthShell title="Acesso em análise" subtitle="Sua conta existe, mas ainda não foi liberada.">
      <div className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warning/25 text-warning-foreground">
            <Clock className="size-4" aria-hidden />
          </span>
          <div className="space-y-1">
            <p className="font-medium text-sm">O que fazer agora</p>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Peça ao <strong className="font-medium text-foreground">administrador de TI</strong> para
              liberar sua conta. Depois disso, entre de novo e o painel abre normalmente.
            </p>
          </div>
        </div>
        <div className="mt-5 flex justify-end border-t pt-4">
          <SignOutButton className="rounded-full" />
        </div>
      </div>
    </AuthShell>
  );
}
