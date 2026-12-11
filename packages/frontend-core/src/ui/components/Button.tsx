import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../internal/cn.js";

const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2",
    "whitespace-nowrap font-semibold",
    "transition-all duration-150 ease-out",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
    "disabled:pointer-events-none disabled:opacity-50",
    "active:scale-[0.97]",
    "select-none cursor-pointer",
  ].join(" "),
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-sm hover:bg-primary-hover",
        accent:
          "bg-accent text-accent-foreground shadow-sm hover:bg-accent-hover",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary-hover",
        success:
          "bg-success text-success-foreground shadow-sm hover:opacity-90",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:opacity-90",
        outline:
          "border border-border-strong bg-transparent text-foreground hover:bg-surface-raised",
        "outline-primary":
          "border border-primary text-primary bg-transparent hover:bg-primary-subtle",
        "outline-accent":
          "border border-accent text-accent-foreground bg-transparent hover:bg-accent-subtle",
        "outline-destructive":
          "border border-destructive text-destructive bg-transparent hover:bg-destructive-subtle",
        ghost: "text-foreground hover:bg-surface-raised",
        "ghost-primary": "text-primary hover:bg-primary-subtle",
        link: "text-primary underline-offset-4 hover:underline p-0 h-auto",
      },
      size: {
        xs: "h-7 px-2.5 text-xs rounded-md gap-1",
        sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
        md: "h-10 px-4 text-sm rounded-lg",
        lg: "h-12 px-6 text-base rounded-xl",
        xl: "h-14 px-8 text-lg rounded-xl",
        "icon-xs": "h-7 w-7 rounded-md p-0",
        "icon-sm": "h-8 w-8 rounded-lg p-0",
        "icon-md": "h-10 w-10 rounded-lg p-0",
        "icon-lg": "h-12 w-12 rounded-xl p-0",
      },
      fullWidth: {
        true: "w-full",
      },
      loading: {
        true: "relative text-transparent pointer-events-none",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  },
);

// ─── Tooltip ────────────────────────────────────────────────

export type TooltipSide = "top" | "bottom" | "left" | "right";

export interface TooltipOptions {
  content: React.ReactNode;
  side?: TooltipSide;
  delayMs?: number;
}

interface TooltipWrapperProps {
  tooltip: TooltipOptions;
  children: React.ReactElement;
}

const sideStyles: Record<TooltipSide, React.CSSProperties> = {
  top: {
    bottom: "calc(100% + 6px)",
    left: "50%",
    transform: "translateX(-50%)",
  },
  bottom: {
    top: "calc(100% + 6px)",
    left: "50%",
    transform: "translateX(-50%)",
  },
  left: {
    right: "calc(100% + 6px)",
    top: "50%",
    transform: "translateY(-50%)",
  },
  right: {
    left: "calc(100% + 6px)",
    top: "50%",
    transform: "translateY(-50%)",
  },
};

const arrowStyles: Record<TooltipSide, React.CSSProperties> = {
  top: {
    top: "100%",
    left: "50%",
    transform: "translateX(-50%)",
    borderWidth: "4px 4px 0",
    borderColor: "hsl(var(--foreground)) transparent transparent",
  },
  bottom: {
    bottom: "100%",
    left: "50%",
    transform: "translateX(-50%)",
    borderWidth: "0 4px 4px",
    borderColor: "transparent transparent hsl(var(--foreground))",
  },
  left: {
    left: "100%",
    top: "50%",
    transform: "translateY(-50%)",
    borderWidth: "4px 0 4px 4px",
    borderColor: "transparent transparent transparent hsl(var(--foreground))",
  },
  right: {
    right: "100%",
    top: "50%",
    transform: "translateY(-50%)",
    borderWidth: "4px 4px 4px 0",
    borderColor: "transparent hsl(var(--foreground)) transparent transparent",
  },
};

const TooltipWrapper: React.FC<TooltipWrapperProps> = ({
  tooltip,
  children,
}) => {
  const { content, side = "top", delayMs = 400 } = tooltip;
  const [visible, setVisible] = React.useState(false);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = () => {
    timerRef.current = setTimeout(() => setVisible(true), delayMs);
  };

  const hide = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setVisible(false);
  };

  React.useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  return (
    <span
      style={{ position: "relative", display: "inline-flex" }}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}

      {visible && (
        <span
          role="tooltip"
          style={{
            position: "absolute",
            zIndex: 50,
            pointerEvents: "none",
            ...sideStyles[side],
            width: "max-content",
          }}
        >
          <span
            style={{
              display: "inline-block",
              background: "hsl(var(--foreground))",
              color: "hsl(var(--background))",
              fontSize: "0.75rem",
              fontWeight: 500,
              lineHeight: 1.4,
              padding: "4px 8px",
              borderRadius: "6px",
              maxWidth: "240px",
            }}
          >
            {content}
          </span>
          <span
            style={{
              position: "absolute",
              width: 0,
              height: 0,
              borderStyle: "solid",
              ...arrowStyles[side],
            }}
          />
        </span>
      )}
    </span>
  );
};

// ─── Button ─────────────────────────────────────────────────

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  loadingText?: string;
  tooltip?: TooltipOptions;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      loading,
      loadingText,
      leftIcon,
      rightIcon,
      fullWidth,
      children,
      disabled,
      tooltip,
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || !!loading;

    const button = (
      <button
        ref={ref}
        disabled={isDisabled}
        className={cn(
          buttonVariants({ variant, size, fullWidth, loading: !!loading }),
          className,
        )}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading && (
          <span className="absolute inset-0 flex items-center justify-center gap-2">
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
              aria-hidden
            />
            {loadingText && (
              <span className="text-current opacity-100">{loadingText}</span>
            )}
          </span>
        )}

        {!loading && leftIcon && (
          <span className="shrink-0" aria-hidden>
            {leftIcon}
          </span>
        )}
        {children !== undefined && <span>{children}</span>}
        {!loading && rightIcon && (
          <span className="shrink-0" aria-hidden>
            {rightIcon}
          </span>
        )}
      </button>
    );

    if (!tooltip) return button;

    return <TooltipWrapper tooltip={tooltip}>{button}</TooltipWrapper>;
  },
);

Button.displayName = "Button";
