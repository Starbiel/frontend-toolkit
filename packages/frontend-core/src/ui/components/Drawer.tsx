import type { ReactNode } from "react";
import { useEffect, useMemo, useId } from "react";
import { createPortal } from "react-dom";
import { cn } from "../internal/cn.js";
import { X } from "lucide-react";
import { useOverlayStack } from "./useOverlayStack.js";

type DrawerAnchor = "left" | "right" | "top" | "bottom";
type DrawerSize = "sm" | "md" | "lg" | "xl";

export type DrawerProps = {
  open: boolean;
  onClose: () => void;
  anchor?: DrawerAnchor;
  size?: DrawerSize;
  title?: ReactNode;
  description?: string;
  footer?: ReactNode;
  hideCloseButton?: boolean;
  disableBackdropClose?: boolean;
  children: ReactNode;
  className?: string;
  overlayClassName?: string;
  animationDuration?: number;
};

const hSizeMap: Record<DrawerSize, string> = {
  sm: "w-72  max-w-full",
  md: "w-96  max-w-full",
  lg: "w-[30rem] max-w-full",
  xl: "w-[40rem] max-w-full",
};

const vSizeMap: Record<DrawerSize, string> = {
  sm: "h-56  max-h-full",
  md: "h-80  max-h-full",
  lg: "h-[28rem] max-h-full",
  xl: "h-[36rem] max-h-full",
};

/* ─────────────────────────────────────────────────────────────
   Component
───────────────────────────────────────────────────────────── */
export function Drawer({
  open,
  onClose,
  anchor = "right",
  size = "md",
  title,
  description,
  footer,
  hideCloseButton,
  disableBackdropClose,
  children,
  className,
  overlayClassName,
  animationDuration = 300,
}: DrawerProps) {
  const titleId = useId();
  const isTopmost = useOverlayStack(open);

  /* esc to close */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isTopmost()) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const { container, hidden } = useMemo(() => {
    const isVertical = anchor === "top" || anchor === "bottom";
    const base = cn(
      "fixed bg-surface border-border shadow-2xl",
      isVertical ? "border-b" : anchor === "left" ? "border-r" : "border-l",
    );

    const containerMap: Record<DrawerAnchor, string> = {
      left: cn(base, hSizeMap[size], "top-0 left-0 h-full"),
      right: cn(base, hSizeMap[size], "top-0 right-0 h-full"),
      top: cn(base, vSizeMap[size], "top-0 left-0 w-full"),
      bottom: cn(base, vSizeMap[size], "bottom-0 left-0 w-full"),
    };

    const hiddenMap: Record<DrawerAnchor, string> = {
      left: "-translate-x-full",
      right: "translate-x-full",
      top: "-translate-y-full",
      bottom: "translate-y-full",
    };

    return { container: containerMap[anchor], hidden: hiddenMap[anchor] };
  }, [anchor, size]);

  if (typeof document === "undefined") return null;

  const showHeader = title || description || !hideCloseButton;

  return createPortal(
    <div
      inert={!open}
      aria-hidden={open ? undefined : true}
      className={cn(
        "fixed inset-0 z-50",
        open ? "pointer-events-auto" : "pointer-events-none",
      )}
    >
      <div
        className={cn(
          "absolute inset-0 bg-black/50 transition-opacity",
          open ? "opacity-100" : "opacity-0",
          overlayClassName,
        )}
        style={{
          transitionDuration: `${animationDuration}ms`,
        }}
        aria-hidden="true"
        onClick={disableBackdropClose ? undefined : onClose}
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={cn(
          container,
          "flex flex-col transition-transform ease-out",
          open ? "translate-x-0 translate-y-0" : hidden,
          className,
        )}
        style={{
          transitionDuration: `${animationDuration}ms`,
        }}
      >
        {showHeader && (
          <header className="flex items-start justify-between gap-4 border-b border-border p-5 shrink-0">
            <div className="space-y-0.5 min-w-0">
              {title && (
                <h2
                  id={titleId}
                  className="text-lg font-semibold text-foreground leading-snug"
                >
                  {title}
                </h2>
              )}
              {description && (
                <p className="text-sm text-foreground-muted">{description}</p>
              )}
            </div>
            {!hideCloseButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className={cn(
                  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                  "border border-border bg-surface text-foreground",
                  "hover:bg-surface-raised transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                <X size={15} aria-hidden />
              </button>
            )}
          </header>
        )}

        <div className="flex-1 overflow-auto p-5 text-foreground">
          {children}
        </div>

        {footer && (
          <footer className="shrink-0 border-t border-border p-5">
            {footer}
          </footer>
        )}
      </section>
    </div>,
    document.body,
  );
}
