import type { ButtonHTMLAttributes } from "react";
import { useEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "../internal/cn.js";

/* ─────────────────────────────────────────────────────────────
   Types
───────────────────────────────────────────────────────────── */
type IconButtonVariant = "filled" | "outline" | "ghost" | "soft";
type IconButtonColor =
  | "neutral"
  | "primary"
  | "accent"
  | "destructive"
  | "success"
  | "warning";
type IconButtonSize = "xs" | "sm" | "md" | "lg" | "xl";
type IconButtonShape = "circular" | "rounded" | "square";

/* ─────────────────────────────────────────────────────────────
   Maps
───────────────────────────────────────────────────────────── */
const sizeMap: Record<IconButtonSize, string> = {
  xs: "h-6 w-6",
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-12 w-12",
  xl: "h-14 w-14",
};

const iconSizeMap: Record<IconButtonSize, number> = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 28,
};

const shapeMap: Record<IconButtonShape, string> = {
  circular: "rounded-full",
  rounded: "rounded-xl",
  square: "rounded-md",
};

const variantColorClasses: Record<
  IconButtonVariant,
  Record<IconButtonColor, string>
> = {
  filled: {
    neutral: "bg-secondary text-secondary-foreground hover:bg-secondary-hover",
    primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
    accent: "bg-accent text-accent-foreground hover:bg-accent-hover",
    destructive: "bg-destructive text-destructive-foreground hover:opacity-90",
    success: "bg-success text-success-foreground hover:opacity-90",
    warning: "bg-warning text-warning-foreground hover:opacity-90",
  },
  outline: {
    neutral: "border border-border text-foreground hover:bg-surface-raised",
    primary: "border border-primary text-primary hover:bg-primary-subtle",
    accent:
      "border border-accent text-accent-foreground hover:bg-accent-subtle",
    destructive:
      "border border-destructive text-destructive hover:bg-destructive-subtle",
    success: "border border-success text-success hover:bg-success-subtle",
    warning:
      "border border-warning text-warning-foreground hover:bg-warning-subtle",
  },
  ghost: {
    neutral: "text-foreground hover:bg-surface-raised",
    primary: "text-primary hover:bg-primary-subtle",
    accent: "text-accent-foreground hover:bg-accent-subtle",
    destructive: "text-destructive hover:bg-destructive-subtle",
    success: "text-success hover:bg-success-subtle",
    warning: "text-warning-foreground hover:bg-warning-subtle",
  },
  soft: {
    neutral: "bg-surface-raised text-foreground",
    primary: "bg-primary-subtle text-primary",
    accent: "bg-accent-subtle text-accent-foreground",
    destructive: "bg-destructive-subtle text-destructive",
    success: "bg-success-subtle text-success",
    warning: "bg-warning-subtle text-warning-foreground",
  },
};

/* ─────────────────────────────────────────────────────────────
   Props
───────────────────────────────────────────────────────────── */
export type IconButtonProps = {
  icon: LucideIcon | HTMLElement;
  ariaLabel: string;
  size?: IconButtonSize;
  variant?: IconButtonVariant;
  color?: IconButtonColor;
  shape?: IconButtonShape;
  iconSize?: number;
  elevated?: boolean;
  /** Badge numérica sobreposta (ex: notificações) */
  badge?: number | string;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label">;

/* ─────────────────────────────────────────────────────────────
   Component
───────────────────────────────────────────────────────────── */
export function IconButton({
  icon: Icon,
  ariaLabel,
  size = "md",
  variant = "filled",
  color = "primary",
  shape = "circular",
  iconSize,
  elevated,
  badge,
  className,
  type = "button",
  disabled,
  ...props
}: IconButtonProps) {
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (Icon instanceof HTMLElement && containerRef.current) {
      containerRef.current.innerHTML = "";
      containerRef.current.appendChild(Icon);
    }
  }, [Icon]);

  return (
    <button
      type={type}
      aria-label={ariaLabel}
      disabled={disabled}
      className={cn(
        "relative inline-flex items-center justify-center",
        "transition-all duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
        "active:scale-[0.93]",
        sizeMap[size],
        shapeMap[shape],
        variantColorClasses[variant][color],
        elevated && "shadow-lg shadow-black/10",
        className,
      )}
      {...props}
    >
      {Icon instanceof HTMLElement ? (
        <span ref={containerRef} className="flex items-center justify-center" />
      ) : (
        <Icon size={iconSize ?? iconSizeMap[size]} aria-hidden />
      )}

      {badge !== undefined && (
        <span
          aria-label={`${badge} notificações`}
          className={cn(
            "absolute -top-1 -right-1 min-w-[1.1rem] h-[1.1rem] px-1",
            "inline-flex items-center justify-center",
            "rounded-full bg-destructive text-destructive-foreground",
            "text-[9px] font-bold leading-none ring-2 ring-background",
          )}
        >
          {badge}
        </span>
      )}
    </button>
  );
}
