"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Sidebar } from "@/components/shell/sidebar";
import { SiteHeader } from "@/components/shell/site-header";
import type { ShellUser } from "@/components/shell/user-menu";

const DESKTOP_QUERY = "(min-width: 1024px)";

function subscribeDesktop(onChange: () => void) {
  const media = window.matchMedia(DESKTOP_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** true na tela larga (menu fixo); false no celular (menu em gaveta). */
function useIsDesktop(): boolean {
  return useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => true,
  );
}

/** Estrutura das telas logadas: menu lateral, topo e conteúdo (Estilo Virtus, 24/11/2026). */
export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const [navOpen, setNavOpen] = useState(false);
  const pathname = usePathname();
  const isDesktop = useIsDesktop();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Janela ficou larga com a gaveta aberta: fecha (senão a página fica sem rolar).
  useEffect(() => {
    if (isDesktop) setNavOpen(false);
  }, [isDesktop]);

  // Foco: entra no menu ao abrir e volta para o botão ☰ ao fechar.
  useEffect(() => {
    if (navOpen) {
      document.querySelector<HTMLElement>("#app-sidebar a")?.focus();
    } else if (wasOpen.current) {
      menuButtonRef.current?.focus();
    }
    wasOpen.current = navOpen;
  }, [navOpen]);

  useEffect(() => {
    if (!navOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setNavOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [navOpen]);

  return (
    <div className="flex min-h-svh bg-background text-foreground">
      <div className="w-0 shrink-0 lg:w-64">
        <Sidebar
          open={navOpen}
          hidden={!isDesktop && !navOpen}
          onNavigate={() => setNavOpen(false)}
        />
      </div>
      {navOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/45 lg:hidden"
          aria-label="Fechar menu"
          onClick={() => setNavOpen(false)}
        />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col">
        <SiteHeader
          user={user}
          navOpen={navOpen}
          onOpenNav={() => setNavOpen(true)}
          menuButtonRef={menuButtonRef}
        />
        <main className="flex-1 px-4 pt-2 pb-10 lg:px-8">
          <div key={pathname} className="page-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
