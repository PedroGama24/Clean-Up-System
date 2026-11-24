"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { BrandMark } from "@/components/shell/brand-mark";
import { NAV_ITEMS, isNavActive } from "@/components/shell/nav";
import { cn } from "@/lib/utils";

/** Menu lateral claro, flutuando como um cartão; item ativo numa pílula escura. */
export function Sidebar({
  open,
  hidden,
  onNavigate,
}: {
  open: boolean;
  /** Gaveta fechada no celular: fora do alcance do teclado e do leitor de tela. */
  hidden: boolean;
  onNavigate: () => void;
}) {
  const pathname = usePathname();
  return (
    <aside
      id="app-sidebar"
      inert={hidden}
      className={cn(
        "fixed top-0 left-0 z-40 flex h-dvh w-64 flex-col p-3 text-sidebar-foreground lg:z-auto lg:p-4 lg:pr-0",
        "transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
        open ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
      )}
    >
      <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-sidebar-border bg-sidebar shadow-sm">
        <div className="px-5 pt-5 pb-4">
          <BrandMark size="sm" />
        </div>
        <nav
          className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-3"
          aria-label="Principal"
        >
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isNavActive(href, pathname);
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-full px-3.5 py-2 text-sm transition-colors duration-150",
                  "outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                  active
                    ? "bg-sidebar-primary font-medium text-sidebar-primary-foreground shadow-sm"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
        <p className="px-5 pb-4 text-muted-foreground text-xs">
          Virtus Telecom · Backoffice
        </p>
      </div>
    </aside>
  );
}
