"use client";

import { Menu as MenuIcon, Moon, Sun } from "lucide-react";
import { usePathname } from "next/navigation";

import { pageTitle } from "@/components/shell/nav";
import { UserMenu, type ShellUser } from "@/components/shell/user-menu";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";

/** Topo discreto (Estilo Virtus): botão sol/lua e a pessoa num menu, à direita. */
export function SiteHeader({
  user,
  navOpen,
  onOpenNav,
  menuButtonRef,
}: {
  user: ShellUser;
  navOpen: boolean;
  onOpenNav: () => void;
  menuButtonRef?: React.Ref<HTMLButtonElement>;
}) {
  const pathname = usePathname();
  const { resolved, setChoice } = useTheme();
  const toDark = resolved !== "dark";

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 bg-background/90 px-4 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="lg:hidden"
          ref={menuButtonRef}
          aria-controls="app-sidebar"
          aria-expanded={navOpen}
          aria-label="Abrir menu"
          onClick={onOpenNav}
        >
          <MenuIcon className="size-4" aria-hidden />
        </Button>
        <p className="sr-only" aria-live="polite">
          {pageTitle(pathname)}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center rounded-full border bg-card p-1 shadow-sm">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="rounded-full"
            aria-label={toDark ? "Mudar para o modo escuro" : "Mudar para o modo claro"}
            title={toDark ? "Modo escuro" : "Modo claro"}
            onClick={(event) => {
              const box = event.currentTarget.getBoundingClientRect();
              setChoice(toDark ? "dark" : "light", {
                x: box.left + box.width / 2,
                y: box.top + box.height / 2,
              });
            }}
          >
            {/* O ícone mostra o modo que você vai ter; gira rápido na troca. */}
            <span
              key={resolved}
              className="inline-flex animate-in fade-in-0 spin-in-90 zoom-in-75 duration-300 motion-reduce:animate-none"
            >
              {toDark ? <Moon className="size-4" aria-hidden /> : <Sun className="size-4" aria-hidden />}
            </span>
          </Button>
        </div>
        <UserMenu user={user} />
      </div>
    </header>
  );
}
