import * as React from "react";
import { cn } from "../internal/cn.js";

export interface SeparatorProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: "horizontal" | "vertical";
  label?: string;
  variant?: "solid" | "dashed" | "dotted";
  decorative?: boolean;
}

export function Separator({
  className,
  orientation = "horizontal",
  label,
  variant = "solid",
  decorative = true,
  ...props
}: SeparatorProps) {
  // Estilos base para a linha
  const lineBase = cn(
    "bg-border shrink", // Usamos shrink para ele poder diminuir se necessário
    variant === "dashed" &&
      "border-dashed border-t border-border bg-transparent",
    variant === "dotted" &&
      "border-dotted border-t border-border bg-transparent",
    orientation === "vertical" ? "w-px h-full" : "h-px w-full",
  );

  // Se tiver label, as linhas laterais devem ser flex-1 para preencher o espaço restante
  const lineWithLabel = cn(lineBase, "flex-1");

  if (label) {
    return (
      <div
        role={decorative ? "none" : "separator"}
        aria-orientation={decorative ? undefined : orientation}
        className={cn(
          "flex items-center w-full gap-3", // w-full aqui garante que ele ocupe a largura do container
          orientation === "vertical" && "flex-col h-full",
          className,
        )}
        {...props}
      >
        <div className={lineWithLabel} />
        <span className="shrink-0 text-[10px] uppercase tracking-wider font-bold text-muted-foreground whitespace-nowrap select-none">
          {label}
        </span>
        <div className={lineWithLabel} />
      </div>
    );
  }

  return (
    <div
      role={decorative ? "none" : "separator"}
      aria-orientation={decorative ? undefined : orientation}
      className={cn(lineBase, className)}
      {...props}
    />
  );
}
