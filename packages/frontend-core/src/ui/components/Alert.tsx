import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../internal/cn.js";
import {
  AlertCircle,
  CheckCircle2,
  Info,
  TriangleAlert,
  X,
} from "lucide-react";

const alertVariants = cva(
  [
    "relative w-full rounded-xl border p-4 text-sm",
    "transition-all duration-200",
  ].join(" "),
  {
    variants: {
      variant: {
        default: "border-border bg-surface text-foreground",
        info: "border-primary/30 bg-primary-subtle text-primary dark:border-primary/40",
        success:
          "border-success/30 bg-success-subtle text-success dark:border-success/40",
        warning:
          "border-warning/30 bg-warning-subtle text-warning-foreground dark:border-warning/40",
        destructive:
          "border-destructive/30 bg-destructive-subtle text-destructive dark:border-destructive/40",
      },
      appearance: {
        subtle: "",
        outline: "bg-transparent",
        filled: "",
      },
    },
    compoundVariants: [
      {
        variant: "default",
        appearance: "filled",
        className: "bg-secondary text-foreground border-border-strong",
      },
      {
        variant: "info",
        appearance: "filled",
        className: "bg-primary text-primary-foreground border-transparent",
      },
      {
        variant: "success",
        appearance: "filled",
        className: "bg-success text-success-foreground border-transparent",
      },
      {
        variant: "warning",
        appearance: "filled",
        className: "bg-warning text-warning-foreground border-transparent",
      },
      {
        variant: "destructive",
        appearance: "filled",
        className:
          "bg-destructive text-destructive-foreground border-transparent",
      },
    ],
    defaultVariants: {
      variant: "default",
      appearance: "subtle",
    },
  },
);

/* ─────────────────────────────────────────────────────────────
   Default icons per variant
───────────────────────────────────────────────────────────── */
const defaultIconMap = {
  default: null,
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  destructive: AlertCircle,
} as const;

/* ─────────────────────────────────────────────────────────────
   Props
───────────────────────────────────────────────────────────── */
export interface AlertProps
  extends
    Omit<React.HTMLAttributes<HTMLDivElement>, "title">,
    VariantProps<typeof alertVariants> {
  title?: React.ReactNode;
  icon?: React.ReactNode | false;
  closeable?: boolean;
  onClose?: () => void;
}

export function Alert({
  className,
  variant = "default",
  appearance,
  title,
  icon,
  closeable,
  onClose,
  children,
  ...props
}: AlertProps) {
  const DefaultIcon = defaultIconMap[variant ?? "default"];

  const renderIcon = () => {
    if (icon === false) return null;
    if (icon) return icon;
    if (DefaultIcon)
      return <DefaultIcon size={18} className="shrink-0 mt-0.5" aria-hidden />;
    return null;
  };

  return (
    <div
      role="alert"
      className={cn(alertVariants({ variant, appearance }), className)}
      {...props}
    >
      <div className="flex items-start gap-3">
        {renderIcon()}

        <div className="flex-1 min-w-0">
          {title && <p className="font-semibold mb-1 leading-snug">{title}</p>}
          {children && (
            <div className="leading-relaxed opacity-90">{children}</div>
          )}
        </div>

        {closeable && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar alerta"
            className={cn(
              "shrink-0 inline-flex items-center justify-center rounded-md p-0.5",
              "opacity-60 hover:opacity-100 transition-opacity",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
          >
            <X size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

export function AlertTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("font-semibold leading-snug mb-1", className)}
      {...props}
    />
  );
}

export function AlertDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-sm leading-relaxed opacity-90", className)}
      {...props}
    />
  );
}
