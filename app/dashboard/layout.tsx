import { AppShell } from "@/components/shell/app-shell";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Só para mostrar quem está logado no topo. O acesso (login + aprovação) é checado no
  // middleware com `getUser()` a cada pedido. Aqui basta ler o token já validado com
  // `getClaims()`: confere a assinatura do JWT e, com chaves assimétricas, nem vai à rede
  // (sem chaves assimétricas, ele mesmo cai no `getUser()`, como antes).
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  const userId = typeof claims?.sub === "string" ? claims.sub : null;

  let nome = "";
  let role: string | null = null;
  if (userId) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("nome_completo, role")
      .eq("id", userId)
      .maybeSingle();
    nome = profile?.nome_completo?.trim() ?? "";
    role = profile?.role ?? null;
  }
  const email = typeof claims?.email === "string" ? claims.email : "";

  return (
    <AppShell user={{ name: nome || email || "Sessão ativa", email, role }}>
      {children}
    </AppShell>
  );
}
