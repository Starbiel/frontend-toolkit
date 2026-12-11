import * as React from "react";
import { cn } from "../internal/cn.js";

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  /** Exibe asterisco vermelho (*) ao lado do label */
  required?: boolean;
  /** Exibe "(opcional)" ao lado do label */
  optional?: boolean;
  /** Tamanho do texto */
  size?: "sm" | "md" | "lg";
  /** Desabilitado — opacidade reduzida */
  disabled?: boolean;
}

const sizeMap = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-base",
} as const;

export function Label({
  className,
  required,
  optional,
  size = "md",
  disabled,
  children,
  ...props
}: LabelProps) {
  return (
    <label
      className={cn(
        "inline-flex items-center gap-5 font-medium text-foreground leading-none",
        sizeMap[size],
        disabled && "opacity-50 cursor-not-allowed",
        className,
      )}
      {...props}
    >
      {children}
      {required && (
        <span className="text-destructive" aria-hidden="true">
          *
        </span>
      )}
      {optional && !required && (
        <span className="ml-1 text-foreground-subtle font-normal">
          (opcional)
        </span>
      )}
    </label>
  );
}
