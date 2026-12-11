import { useMemo, useState } from "react";
import { User } from "lucide-react";
import { cn } from "../internal/cn.js";

/* ─────────────────────────────────────────────────────────────
   Types
───────────────────────────────────────────────────────────── */
type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
type AvatarVariant = "filled" | "outlined";
type AvatarShape = "circular" | "rounded" | "square";
type AvatarStatus = "online" | "offline" | "busy" | "away";
type AvatarColor =
  | "neutral"
  | "primary"
  | "accent"
  | "destructive"
  | "success"
  | "warning";

/* ─────────────────────────────────────────────────────────────
   Maps
───────────────────────────────────────────────────────────── */
const sizeMap: Record<AvatarSize, string> = {
  xs: "h-7 w-7 text-[10px]",
  sm: "h-9 w-9 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-14 w-14 text-base",
  xl: "h-16 w-16 text-lg",
  "2xl": "h-20 w-20 text-xl",
};

const iconSizeMap: Record<AvatarSize, number> = {
  xs: 12,
  sm: 14,
  md: 18,
  lg: 22,
  xl: 26,
  "2xl": 32,
};

const radiusMap: Record<AvatarShape, string> = {
  circular: "rounded-full",
  rounded: "rounded-xl",
  square: "rounded-md",
};

const colorMap: Record<AvatarColor, Record<AvatarVariant, string>> = {
  neutral: {
    filled: "bg-secondary text-secondary-foreground",
    outlined: "border-2 border-border text-foreground bg-surface",
  },
  primary: {
    filled: "bg-primary-subtle text-primary",
    outlined: "border-2 border-primary text-primary bg-surface",
  },
  accent: {
    filled: "bg-accent-subtle text-accent-foreground",
    outlined: "border-2 border-accent text-accent-foreground bg-surface",
  },
  destructive: {
    filled: "bg-destructive-subtle text-destructive",
    outlined: "border-2 border-destructive text-destructive bg-surface",
  },
  success: {
    filled: "bg-success-subtle text-success",
    outlined: "border-2 border-success text-success bg-surface",
  },
  warning: {
    filled: "bg-warning-subtle text-warning-foreground",
    outlined: "border-2 border-warning text-warning-foreground bg-surface",
  },
};

const statusColorMap: Record<AvatarStatus, string> = {
  online: "bg-success",
  offline: "bg-foreground-subtle",
  busy: "bg-destructive",
  away: "bg-warning",
};

const statusSizeMap: Record<AvatarSize, string> = {
  xs: "h-1.5 w-1.5 border",
  sm: "h-2 w-2 border",
  md: "h-2.5 w-2.5 border-[1.5px]",
  lg: "h-3 w-3 border-2",
  xl: "h-3.5 w-3.5 border-2",
  "2xl": "h-4 w-4 border-2",
};

/* ─────────────────────────────────────────────────────────────
   Props
───────────────────────────────────────────────────────────── */
export type AvatarProps = {
  src?: string;
  alt?: string;
  name?: string;
  size?: AvatarSize;
  variant?: AvatarVariant;
  shape?: AvatarShape;
  color?: AvatarColor;
  /** Indicador de status (bolinha colorida) */
  status?: AvatarStatus;
  elevated?: boolean;
  className?: string;
};

/* ─────────────────────────────────────────────────────────────
   Helpers
───────────────────────────────────────────────────────────── */
function getInitials(name?: string) {
  if (!name) return "";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/* ─────────────────────────────────────────────────────────────
   Avatar
───────────────────────────────────────────────────────────── */
export function Avatar({
  src,
  alt,
  name,
  size = "md",
  variant = "filled",
  shape = "circular",
  color = "neutral",
  status,
  elevated,
  className,
}: AvatarProps) {
  const [errored, setErrored] = useState(false);
  const initials = useMemo(() => getInitials(name ?? alt), [name, alt]);
  const showFallback = !src || errored;

  return (
    <span
      className={cn(
        "relative inline-flex items-center justify-center font-semibold shrink-0",
        sizeMap[size],
        radiusMap[shape],
        colorMap[color][variant],
        elevated && "shadow-lg shadow-black/10",
        className,
      )}
      aria-label={alt ?? name}
      title={name}
    >
      {!showFallback ? (
        <img
          src={src}
          alt={alt ?? name}
          className={cn("h-full w-full object-cover", radiusMap[shape])}
          onError={() => setErrored(true)}
        />
      ) : initials ? (
        <span aria-hidden>{initials}</span>
      ) : (
        <span
          aria-hidden
          className="flex h-full w-full items-center justify-center text-foreground-subtle"
        >
          <User size={iconSizeMap[size]} />
        </span>
      )}

      {status && (
        <span
          aria-label={status}
          className={cn(
            "absolute bottom-0 right-0 rounded-full border-background",
            statusColorMap[status],
            statusSizeMap[size],
          )}
        />
      )}
    </span>
  );
}

/* ─────────────────────────────────────────────────────────────
   AvatarGroup — empilhamento horizontal
───────────────────────────────────────────────────────────── */
export type AvatarGroupProps = {
  items: AvatarProps[];
  max?: number;
  size?: AvatarSize;
  className?: string;
};

export function AvatarGroup({
  items,
  max = 4,
  size = "md",
  className,
}: AvatarGroupProps) {
  const visible = items.slice(0, max);
  const surplus = items.length - max;

  return (
    <div className={cn("flex items-center", className)}>
      {visible.map((item, i) => (
        <span
          key={i}
          className={cn(
            "ring-2 ring-background rounded-full",
            i > 0 && "-ml-2.5",
          )}
          style={{ zIndex: visible.length - i }}
        >
          <Avatar {...item} size={size} />
        </span>
      ))}
      {surplus > 0 && (
        <span
          className={cn(
            "relative -ml-2.5 ring-2 ring-background rounded-full",
            "inline-flex items-center justify-center",
            "bg-secondary text-secondary-foreground font-semibold",
            sizeMap[size],
          )}
        >
          +{surplus}
        </span>
      )}
    </div>
  );
}
