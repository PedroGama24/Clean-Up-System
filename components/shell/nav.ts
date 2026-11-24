import { ClipboardPlus, Network, Users, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

/** Menu principal (Estilo Virtus, 24/11/2026). */
export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "CTOs", icon: Network },
  { href: "/dashboard/nova-cto", label: "Novo clean up", icon: ClipboardPlus },
  { href: "/dashboard/tecnicos", label: "Técnicos", icon: Users },
];

/**
 * "/dashboard" só fica ativo na própria página e nas telas de CTO (/dashboard/cto/...);
 * os outros itens ficam ativos na página e nas subpáginas.
 */
export function isNavActive(href: string, pathname: string): boolean {
  if (href === "/dashboard") {
    return pathname === "/dashboard" || pathname.startsWith("/dashboard/cto/");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function pageTitle(pathname: string): string {
  if (pathname.startsWith("/dashboard/cto/")) return "Atualizar auditoria da CTO";
  return NAV_ITEMS.find((item) => isNavActive(item.href, pathname))?.label ?? "Sistema CleanUp";
}
