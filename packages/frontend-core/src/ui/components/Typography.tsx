import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../internal/cn.js";

const typographyVariants = cva("", {
  variants: {
    variant: {
      /** Display — títulos grandes, font-display */
      "display-2xl":
        "font-display text-7xl font-extrabold tracking-tight leading-none",
      "display-xl":
        "font-display text-6xl font-extrabold tracking-tight leading-none",
      "display-lg":
        "font-display text-5xl font-bold tracking-tight leading-tight",
      "display-md":
        "font-display text-4xl font-bold tracking-tight leading-tight",
      "display-sm":
        "font-display text-3xl font-bold tracking-tight leading-snug",
      /** Headings */
      h1: "text-4xl font-bold tracking-tight leading-tight",
      h2: "text-3xl font-semibold tracking-tight leading-snug",
      h3: "text-2xl font-semibold leading-snug",
      h4: "text-xl font-semibold leading-snug",
      h5: "text-lg font-medium leading-snug",
      h6: "text-base font-medium leading-snug",
      /** Corpo */
      "body-lg": "text-lg leading-relaxed",
      body: "text-base leading-relaxed",
      "body-sm": "text-sm leading-relaxed",
      /** Utilitários */
      lead: "text-xl font-normal leading-relaxed text-foreground-muted",
      small: "text-sm text-foreground-muted leading-snug",
      caption: "text-xs text-foreground-subtle leading-snug",
      overline:
        "text-xs font-semibold uppercase tracking-widest text-foreground-muted",
      code: "font-mono text-sm bg-surface-raised px-1.5 py-0.5 rounded",
    },
    color: {
      default: "text-foreground",
      primary: "text-primary",
      muted: "text-foreground-muted",
      subtle: "text-foreground-subtle",
      accent: "text-accent-foreground",
      destructive: "text-destructive",
      success: "text-success",
      warning: "text-warning-foreground",
      inherit: "text-inherit",
    },
    weight: {
      thin: "font-thin",
      light: "font-light",
      normal: "font-normal",
      medium: "font-medium",
      semibold: "font-semibold",
      bold: "font-bold",
      extrabold: "font-extrabold",
    },
    align: {
      left: "text-left",
      center: "text-center",
      right: "text-right",
      justify: "text-justify",
    },
    truncate: {
      true: "truncate",
      clamp: "line-clamp-2",
      false: "",
    },
  },
  defaultVariants: {
    variant: "body",
    color: "default",
  },
});

const variantTagMap: Partial<
  Record<
    NonNullable<VariantProps<typeof typographyVariants>["variant"]>,
    React.ElementType
  >
> = {
  "display-2xl": "h1",
  "display-xl": "h1",
  "display-lg": "h1",
  "display-md": "h1",
  "display-sm": "h2",
  h1: "h1",
  h2: "h2",
  h3: "h3",
  h4: "h4",
  h5: "h5",
  h6: "h6",
  lead: "p",
  small: "p",
  caption: "span",
  overline: "span",
  code: "code",
};

export interface TypographyProps
  extends
    Omit<React.HTMLAttributes<HTMLElement>, "color">,
    VariantProps<typeof typographyVariants> {
  as?: React.ElementType;
  clampLines?: number;
}

export function Typography({
  as,
  variant = "body",
  color,
  weight,
  align,
  truncate,
  clampLines,
  className,
  ...props
}: TypographyProps) {
  const Component = as ?? variantTagMap[variant!] ?? "p";

  return (
    <Component
      className={cn(
        typographyVariants({ variant, color, weight, align, truncate }),
        clampLines && `line-clamp-${clampLines}`,
        className,
      )}
      {...props}
    />
  );
}
