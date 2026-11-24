import { AppShell } from "@/components/shell/app-shell";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Só para mostrar quem está logado no topo. O acesso continua sendo checado no middleware.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let nome = "";
  let role: string | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("nome_completo, role")
      .eq("id", user.id)
      .maybeSingle();
    nome = profile?.nome_completo?.trim() ?? "";
    role = profile?.role ?? null;
  }
  const email = user?.email ?? "";

  return (
    <AppShell user={{ name: nome || email || "Sessão ativa", email, role }}>
      {children}
    </AppShell>
  );
}
