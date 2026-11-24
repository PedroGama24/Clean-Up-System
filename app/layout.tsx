import type { Metadata } from "next";
import { Geist, Geist_Mono, Source_Serif_4 } from "next/font/google";

import { Providers } from "@/components/providers";
import "./globals.css";

// Estilo Virtus (24/11/2026): Geist para o texto, Source Serif 4 para os títulos.
// next/font baixa as fontes no build e serve pelo próprio site (nada de link externo).
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sistema CleanUp",
  description: "Gestão de CTOs e ocupação de portas — backoffice telecom",
};

// Roda antes da página aparecer: quem usa o modo escuro não vê um clarão branco.
// Mesma regra de lib/theme.ts (chave "cleanup-theme").
const themeInitScript = `(function(){try{var c=null;try{c=localStorage.getItem("cleanup-theme")}catch(e){}var d=c==="dark"||(c!=="light"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d)document.documentElement.classList.add("dark");document.documentElement.style.colorScheme=d?"dark":"light"}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${sourceSerif.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
