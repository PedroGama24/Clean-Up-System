"use client";

import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";

/** Botão sol/lua: o tema novo se espalha em círculo a partir dele; o ícone mostra o modo que você vai ter. */
export function ThemeToggle() {
  const { resolved, setChoice } = useTheme();
  const toDark = resolved !== "dark";
  return (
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
      <span
        key={resolved}
        className="inline-flex animate-in fade-in-0 spin-in-90 zoom-in-75 duration-300 motion-reduce:animate-none"
      >
        {toDark ? <Moon className="size-4" aria-hidden /> : <Sun className="size-4" aria-hidden />}
      </span>
    </Button>
  );
}
