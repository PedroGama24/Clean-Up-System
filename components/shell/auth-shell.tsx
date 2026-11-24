import { BrandMark } from "@/components/shell/brand-mark";
import { ThemeToggle } from "@/components/shell/theme-toggle";

/**
 * Telas de fora do sistema (início, login, cadastro, acesso pendente) no Estilo Virtus:
 * fundo cinza-quente, logo em cima, um cartão branco no meio e o sol/lua no canto.
 */
export function AuthShell({
  title,
  subtitle,
  children,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-end px-4 lg:px-8">
        <div className="rounded-full border bg-card p-1 shadow-sm">
          <ThemeToggle />
        </div>
      </header>
      <main className="page-in flex flex-1 flex-col items-center px-4 pt-2 pb-12 sm:justify-center sm:pt-0">
        <div className={wide ? "w-full max-w-2xl" : "w-full max-w-md"}>
          <BrandMark className="mb-6" />
          <h1 className="text-2xl sm:text-3xl">{title}</h1>
          {subtitle ? <p className="mt-1 text-muted-foreground text-sm">{subtitle}</p> : null}
          <div className="mt-5">{children}</div>
        </div>
      </main>
      <footer className="px-4 pb-6 text-center text-muted-foreground text-xs">
        Virtus Telecom · Sistema CleanUp · Uso interno
      </footer>
    </div>
  );
}
