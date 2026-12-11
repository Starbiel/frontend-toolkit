import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../internal/cn.js";

/* ─────────────────────────────────────────────────────────────
   Variants
───────────────────────────────────────────────────────────── */

const cardVariants = cva(
  [
    "rounded-xl border bg-surface text-foreground",
    "transition-all duration-200 ease-out",
  ].join(" "),
  {
    variants: {
      variant: {
        default: "border-border shadow-sm",
        elevated: "border-border shadow-md",
        outlined: "border-border-strong shadow-none",
        flat: "border-transparent shadow-none bg-surface-raised",
        primary:
          "border-primary/20 bg-primary text-primary-foreground shadow-md",
        accent: "border-accent/20 bg-accent text-accent-foreground shadow-md",
      },
      interactive: {
        true: [
          "cursor-pointer select-none",
          "hover:shadow-lg hover:-translate-y-0.5",
          "active:scale-[0.99] active:shadow-sm",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        ].join(" "),
      },
      padding: {
        none: "",
        xs: "p-3",
        sm: "p-4",
        md: "p-6",
        lg: "p-8",
        xl: "p-10",
      },
    },
    defaultVariants: {
      variant: "default",
      padding: "none",
    },
  },
);

type CardOwnProps = VariantProps<typeof cardVariants> & {
  as?: React.ElementType;
  accentColor?: "primary" | "accent" | "success" | "warning" | "destructive";
  loading?: boolean;
};

type CardProps<C extends React.ElementType> = CardOwnProps &
  Omit<React.ComponentPropsWithoutRef<C>, keyof CardOwnProps>;

type CardComponent = <C extends React.ElementType = "div">(
  props: CardProps<C> & { ref?: React.Ref<Element> },
) => React.ReactElement | null;

const CardRender = <C extends React.ElementType = "div">(
  {
    as,
    className,
    variant,
    interactive: interactiveProp,
    padding,
    accentColor,
    loading,
    onClick,
    onKeyDown,
    children,
    ...props
  }: CardProps<C>,
  ref: React.Ref<Element>,
) => {
  const Component = as || "div";
  const interactive = interactiveProp ?? !!onClick;

  const accentColorMap = {
    primary: "bg-primary",
    accent: "bg-accent",
    success: "bg-success",
    warning: "bg-warning",
    destructive: "bg-destructive",
  } as const;

  return (
    <Component
      ref={ref}
      className={cn(
        cardVariants({ variant, interactive, padding }),
        accentColor && "overflow-hidden",
        loading && "pointer-events-none",
        className,
      )}
      onClick={onClick}
      tabIndex={interactive ? 0 : undefined}
      role={interactive ? "button" : undefined}
      onKeyDown={
        interactive
          ? (e: React.KeyboardEvent<any>) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick?.(e as any);
              }
              onKeyDown?.(e);
            }
          : onKeyDown
      }
      {...props}
    >
      {accentColor && (
        <div className={cn("h-1 w-full", accentColorMap[accentColor])} />
      )}

      {loading ? (
        <div className="animate-pulse space-y-3 p-6">
          <div className="h-4 rounded bg-surface-raised w-3/4" />
          <div className="h-3 rounded bg-surface-raised w-full" />
          <div className="h-3 rounded bg-surface-raised w-5/6" />
        </div>
      ) : (
        children
      )}
    </Component>
  );
};
export const Card = React.forwardRef(CardRender) as CardComponent;

/* ─────────────────────────────────────────────────────────────
   Subcomponents
───────────────────────────────────────────────────────────── */

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex flex-col gap-1.5 px-6 pt-6 pb-4", className)}
      {...props}
    />
  );
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        "font-display text-xl font-semibold leading-snug tracking-tight text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-sm text-foreground-muted leading-relaxed", className)}
      {...props}
    />
  );
}

export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-6 pb-6", className)} {...props} />;
}

export function CardFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 px-6 py-4 border-t border-border",
        className,
      )}
      {...props}
    />
  );
}

export function CardSection({
  className,
  label,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { label?: string }) {
  return (
    <div
      className={cn(
        "px-6 py-4 border-t border-border first:border-t-0",
        className,
      )}
      {...props}
    >
      {label && (
        <p className="text-xs font-semibold uppercase tracking-widest text-foreground-subtle mb-3">
          {label}
        </p>
      )}
      {children}
    </div>
  );
}
