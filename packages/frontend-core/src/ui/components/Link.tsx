import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../internal/cn.js";
import type { LucideIcon } from "lucide-react";
import { ExternalLink } from "lucide-react";

/* ─────────────────────────────────────────────────────────────
   Variants
───────────────────────────────────────────────────────────── */
const linkVariants = cva(
  [
    "inline-flex items-center gap-1 rounded-sm",
    "transition-colors duration-150",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
  ].join(" "),
  {
    variants: {
      underline: {
        none: "no-underline",
        hover: "hover:underline underline-offset-4",
        always: "underline underline-offset-4",
      },
      color: {
        default: "text-foreground hover:text-foreground/80",
        primary: "text-primary hover:text-primary-hover",
        accent: "text-accent-foreground hover:opacity-80",
        muted: "text-foreground-muted hover:text-foreground",
        inherit: "text-inherit",
      },
      size: {
        sm: "text-xs",
        md: "text-sm",
        lg: "text-base",
      },
      disabled: {
        true: "pointer-events-none opacity-50",
      },
    },
    defaultVariants: {
      underline: "hover",
      color: "primary",
      size: "md",
    },
  },
);

/* ─────────────────────────────────────────────────────────────
   Props
───────────────────────────────────────────────────────────── */
type LinkOwnProps = {
  as?: React.ElementType;
  disabled?: boolean;
  /** Ícone à esquerda */
  leftIcon?: LucideIcon;
  /** Mostra ícone de link externo automaticamente */
  external?: boolean;
};

type LinkProps<T extends React.ElementType = "a"> = LinkOwnProps &
  VariantProps<typeof linkVariants> &
  Omit<React.ComponentPropsWithoutRef<T>, keyof LinkOwnProps>;

/* ─────────────────────────────────────────────────────────────
   Component
───────────────────────────────────────────────────────────── */
export const Link = React.forwardRef(
  <T extends React.ElementType = "a">(
    {
      as,
      className,
      underline,
      color,
      size,
      disabled,
      external,
      leftIcon: LeftIcon,
      tabIndex,
      children,
      ...props
    }: LinkProps<T>,
    ref: React.Ref<Element>,
  ) => {
    const Component = as ?? "a";
    const externalProps = external
      ? { target: "_blank", rel: "noopener noreferrer" }
      : {};

    return (
      <Component
        ref={ref}
        className={cn(
          linkVariants({ underline, color, size, disabled }),
          className,
        )}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : tabIndex}
        {...externalProps}
        {...props}
      >
        {LeftIcon && <LeftIcon size={12} aria-hidden />}
        {children}
        {external && (
          <ExternalLink size={11} aria-hidden className="opacity-60" />
        )}
      </Component>
    );
  },
);

Link.displayName = "Link";
