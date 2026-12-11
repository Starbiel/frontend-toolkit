import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../internal/cn.js";
import type { LucideIcon } from "lucide-react";

const badgeVariants = cva(
  [
    "inline-flex items-center justify-center text-center gap-1.5 font-semibold",
    "whitespace-nowrap leading-none tabular-nums select-none",
    "transition-all duration-150",
  ].join(" "),
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        secondary: "bg-secondary text-secondary-foreground",
        accent: "bg-accent text-accent-foreground",
        outline: "border border-border-strong text-foreground bg-transparent",
        destructive: "bg-destructive text-destructive-foreground",
        success: "bg-success text-success-foreground",
        warning: "bg-warning text-warning-foreground",
        info: "bg-brand text-brand-foreground",
        brand: "bg-brand text-brand-foreground",
        "default-subtle": "bg-primary-subtle text-primary",
        "destructive-subtle": "bg-destructive-subtle",
        "success-subtle": "bg-success-subtle text-success",
        "warning-subtle": "bg-warning-subtle ",
        "accent-subtle": "bg-accent-subtle text-accent-foreground",
        "brand-subtle": "bg-brand-subtle ",
        "info-subtle": "bg-info-subtle",
      },
      size: {
        sm: "px-2 py-0.5 text-[11px] rounded-full",
        md: "px-2.5 py-0.5 text-xs rounded-full",
        lg: "px-3 py-1 text-sm rounded-full",
        square: "h-5 min-w-5 px-1 justify-center text-[10px] rounded-md",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  },
);

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

/**
 * Classe de hover por variante. Onde o tema já define um tom "-hover" dedicado
 * (primary, secondary, accent, brand) ele é usado; nas variantes de estado sem
 * token próprio (destructive, success, warning) cai para opacidade, que funciona
 * com qualquer cor sem exigir novas variáveis no tema.
 */
const hoverClasses: Record<BadgeVariant, string> = {
  default: "hover:bg-primary-hover",
  secondary: "hover:bg-secondary-hover",
  accent: "hover:bg-accent-hover",
  outline: "hover:bg-muted hover:border-border-strong",
  destructive: "hover:opacity-90",
  success: "hover:opacity-90",
  warning: "hover:opacity-90",
  info: "hover:bg-brand-hover",
  brand: "hover:bg-brand-hover",
  "default-subtle": "hover:opacity-80",
  "destructive-subtle": "hover:opacity-80",
  "success-subtle": "hover:opacity-80",
  "warning-subtle": "hover:opacity-80",
  "accent-subtle": "hover:opacity-80",
  "brand-subtle": "hover:opacity-80",
  "info-subtle": "hover:opacity-80",
};

export interface BadgeProps
  extends
    React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  icon?: LucideIcon;
  dot?: boolean;
  pulse?: boolean;
  direction?: "horizontal" | "vertical";
  /** Marque como true quando o badge for clicável (filtro, chip removível etc.). Ativa hover, foco visível e leve feedback de clique. */
  interactive?: boolean;
}

export function Badge({
  className,
  variant = "default",
  size,
  icon: Icon,
  dot,
  pulse,
  children,
  direction = "horizontal",
  interactive = false,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        badgeVariants({ variant, size }),
        direction === "vertical" ? "flex-col" : "flex-row",
        interactive && [
          hoverClasses[variant ?? "default"],
          "cursor-pointer active:scale-[0.97]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        ],
        className,
      )}
      tabIndex={interactive ? 0 : undefined}
      {...props}
    >
      {dot && (
        <span className="relative flex h-1.5 w-1.5 shrink-0">
          {pulse && (
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75" />
          )}
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-current" />
        </span>
      )}
      {Icon && !dot && <Icon size={10} aria-hidden className="shrink-0" />}
      {children}
    </span>
  );
}
