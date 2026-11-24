# Estilo Virtus — Etapas 1 e 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the CleanUp app the Virtus look (base shell + CTO dashboard) without touching business rules.

**Architecture:** Tokens in `app/globals.css`; fonts via `next/font/google`; client-side theme store + inline head script; new `components/shell/*` (sidebar, header, user menu, app shell) used by `app/dashboard/layout.tsx`; dashboard refactor in place, with a single occupancy catalog + `StatusBadge`.

**Tech Stack:** Next.js 15 App Router, React 19, Tailwind 4, @base-ui/react, lucide-react, Supabase SSR.

**Spec:** `docs/superpowers/specs/2026-11-24-estilo-virtus-design.md`

## Global Constraints
- No change to SQL, server actions, fetchers, URL param names (`q`, `cidade`, `tecnico`, `bko`) or the "crítica = vagas_atuais <= 1" rule.
- No new npm dependencies.
- Colors only through CSS variables; no `transition: all`; motion 150–250 ms `cubic-bezier(0.23, 1, 0.32, 1)`; `prefers-reduced-motion` disables slides.
- Theme key `cleanup-theme`; choices `light | dark | system`.
- No uppercase overlines, no gradients/grid/backdrop-blur decorations.
- The project has no test runner: verification = `npx tsc --noEmit`, `npm run lint`, `npm run build`, and a check in a local browser.

## Review Focus
- Theme flash: a dark-mode user reloads → page must not flash white (inline script runs before paint).
- Mobile 375 px: the sidebar becomes a drawer; Esc and backdrop close it; no horizontal page scroll.
- A user with no `nome_completo` → menu shows the e-mail and initials from the e-mail.
- Filters panel with active filters while closed → the count on "Filtros" and the chips stay visible; "Limpar filtros" only appears when something is active.
- Empty states: no CTOs at all vs. filters that match nothing → different messages, both still work.

---

### Task 1: Tokens, fonts, theme (Etapa 1a)
**Files:** Modify `app/globals.css`, `app/layout.tsx`; Create `lib/theme.ts`, `public/virtus-telecom.png` (copied from the Virtus repo).
- [ ] Port the `:root`/`.dark` tokens, the `--font-heading`, the h1/h2 base rule and the view-transition CSS from Virtus `src/index.css`; map `--font-sans` to the Geist variable from next/font and `--font-heading` to Source Serif 4.
- [ ] `lib/theme.ts`: `useTheme(): { choice, resolved, setChoice(choice, origin?) }`, same behavior as Virtus `src/lib/theme.ts`, key `cleanup-theme`, marked `"use client"`-safe (no window access at import time on the server).
- [ ] Inline `<script>` in `app/layout.tsx` `<head>` that applies the `.dark` class before paint.
- [ ] Verify: `npx tsc --noEmit` passes.

### Task 2: Shell — sidebar, header, user menu (Etapa 1b)
**Files:** Create `components/shell/app-shell.tsx`, `sidebar.tsx`, `site-header.tsx`, `user-menu.tsx`, `nav.ts`; Modify `app/dashboard/layout.tsx` (server: fetch user e-mail, `profiles.nome_completo`, `role`), `components/providers.tsx` (Toaster follows the theme).
- [ ] `nav.ts`: `NAV_ITEMS = [{ href: "/dashboard", label: "CTOs" }, { href: "/dashboard/nova-cto", label: "Novo clean up" }, { href: "/dashboard/tecnicos", label: "Técnicos" }]` with icons; active = exact for `/dashboard`, otherwise a prefix match (so `/dashboard/cto/[id]` highlights CTOs).
- [ ] `AppShell({ user: { name: string; email: string; role: string | null }, children })`: the sidebar is a fixed w-64 floating card on desktop and a drawer on mobile; a page fade on pathname change (CSS keyframe, none under reduced motion).
- [ ] `UserMenu` with base-ui Menu: name, role · e-mail, Aparência (Claro/Escuro/Igual ao computador), Sair (reuses the existing Supabase signOut logic, shows "Saindo…").
- [ ] Verify: tsc + lint pass.

### Task 3: Dashboard (Etapa 2)
**Files:** Modify `app/dashboard/page.tsx`, `components/dashboard/dashboard-cto-section.tsx`, `components/dashboard/cto-data-table.tsx`, `app/dashboard/cto-table-skeleton.tsx`; Create `lib/status/ocupacao.ts`, `components/ui/status-badge.tsx`.
- [ ] `ocupacao.ts`: `getOcupacao(vagas: number, capacidade: number): { key: "critica" | "com_vagas"; label; description; tone; icon }`, where `critica` means `vagas <= 1`.
- [ ] `StatusBadge({ tone, icon, label, title? })`: a single-line pill with icon + text.
- [ ] Page header on one line (serif title + "N CTOs · atualizado agora" context; Exportar + Novo clean up on the right).
- [ ] Number cards: white, large numbers; only "CTOs críticas" is a toggle button (`aria-pressed`); the others are static.
- [ ] Search always visible (submit on Enter, with a search icon); a "Filtros" button with a count opens a sliding panel with the 3 selects; active filters as removable chips; "Limpar filtros" only when something is active.
- [ ] Table: "Ocupação" column = StatusBadge + "N de M livres" (replaces Capacidade/Vagas); dates via the existing formatter; remove the "Dica" box.
- [ ] Verify: tsc, lint, build; check in the browser at 1280 and 375 px, light and dark.

### Task 4: Review + commit + vault
- [ ] Fresh reviewer subagent on the branch diff; fix the real findings.
- [ ] `git add` the specific files (never `prompt-bairro-rua-cto.md`), commit locally.
- [ ] Add a row to the vault Feedbacks table.
