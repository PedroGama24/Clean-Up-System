"use client";

import { Menu } from "@base-ui/react/menu";
import { Check, ChevronDown, Loader2, LogOut, Monitor, Moon, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { createClient } from "@/lib/supabase/client";
import { useTheme, type ThemeChoice } from "@/lib/theme";

export type ShellUser = {
  name: string;
  email: string;
  role: string | null;
};

const ROLE_LABEL: Record<string, string> = {
  admin: "Administrador",
  backoffice: "BKO",
};

const THEMES: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Claro", icon: Sun },
  { value: "dark", label: "Escuro", icon: Moon },
  { value: "system", label: "Igual ao computador", icon: Monitor },
];

function initials(text: string): string {
  const base = text.includes("@")
    ? (text.split("@")[0] ?? "").replace(/[._-]+/g, " ")
    : text;
  const words = base.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "?";
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

const itemClass =
  "flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm outline-none data-[highlighted]:bg-muted";

/** A pessoa logada num menu: nome, papel, e-mail, Aparência e Sair. */
export function UserMenu({ user }: { user: ShellUser }) {
  const router = useRouter();
  const { choice, setChoice } = useTheme();
  const [pending, setPending] = useState(false);
  const role = user.role ? (ROLE_LABEL[user.role] ?? user.role) : null;

  async function onSignOut() {
    setPending(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.replace("/login");
      router.refresh();
    } catch {
      setPending(false);
    }
  }

  return (
    <Menu.Root>
      <Menu.Trigger
        className="flex items-center gap-2 rounded-full border bg-card py-1 pr-2.5 pl-1 shadow-sm outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        aria-label={`Conta de ${user.name}`}
      >
        <span
          aria-hidden
          className="flex size-7 items-center justify-center rounded-full bg-ink font-semibold text-[11px] text-ink-foreground"
        >
          {initials(user.name)}
        </span>
        <span className="hidden max-w-40 truncate font-medium text-sm sm:block">
          {user.name}
        </span>
        <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={8} className="z-50">
          <Menu.Popup className="w-64 origin-[var(--transform-origin)] rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg outline-none transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 motion-reduce:transition-none">
            <div className="px-2.5 py-2">
              <p className="truncate font-medium text-sm">{user.name}</p>
              <p className="truncate text-muted-foreground text-xs">
                {role ? `${role} · ` : ""}
                {user.email}
              </p>
            </div>
            <Menu.Separator className="my-1 h-px bg-border" />
            <Menu.Group>
              <Menu.GroupLabel className="px-2.5 pt-1 pb-1 text-muted-foreground text-xs">
                Aparência
              </Menu.GroupLabel>
              <Menu.RadioGroup
                value={choice}
                onValueChange={(value) => setChoice(value as ThemeChoice)}
              >
                {THEMES.map(({ value, label, icon: Icon }) => (
                  <Menu.RadioItem
                    key={value}
                    value={value}
                    closeOnClick
                    className={itemClass}
                  >
                    <Icon className="size-4 text-muted-foreground" aria-hidden />
                    <span className="flex-1">{label}</span>
                    <Menu.RadioItemIndicator>
                      <Check className="size-4" aria-hidden />
                    </Menu.RadioItemIndicator>
                  </Menu.RadioItem>
                ))}
              </Menu.RadioGroup>
            </Menu.Group>
            <Menu.Separator className="my-1 h-px bg-border" />
            <Menu.Item
              disabled={pending}
              closeOnClick={false}
              onClick={() => void onSignOut()}
              className={`${itemClass} text-destructive data-[disabled]:opacity-50 data-[highlighted]:bg-destructive/10`}
            >
              {pending ? (
                <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
              ) : (
                <LogOut className="size-4" aria-hidden />
              )}
              {pending ? "Saindo…" : "Sair"}
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
