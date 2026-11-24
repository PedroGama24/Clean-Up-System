"use client";

import { Toaster } from "@/components/ui/sonner";
import { useTheme } from "@/lib/theme";

export function Providers({ children }: { children: React.ReactNode }) {
  const { resolved } = useTheme();
  return (
    <>
      {children}
      <Toaster richColors position="top-center" theme={resolved} />
    </>
  );
}
