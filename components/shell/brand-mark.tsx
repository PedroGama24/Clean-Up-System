/* eslint-disable @next/next/no-img-element -- logo pequeno e fixo; next/image não traz ganho aqui */
import { cn } from "@/lib/utils";

export function BrandMark({
  size = "md",
  className,
}: {
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col", className)}>
      <img
        src="/virtus-telecom.png"
        alt="Virtus Telecom"
        className={cn(
          "w-auto max-w-full object-contain object-left",
          size === "sm" ? "h-10" : "h-14",
        )}
      />
      <p className="mt-2 font-semibold text-sm tracking-tight">Sistema CleanUp</p>
    </div>
  );
}
