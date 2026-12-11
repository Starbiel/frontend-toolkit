import type { ReactNode } from "react";
import { useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "../internal/cn.js";
import { useOverlayStack } from "./useOverlayStack.js";

/* ─────────────────────────────────────────────────────────────
   Shared close button
───────────────────────────────────────────────────────────── */
function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-lg shrink-0",
        "border border-border bg-surface text-foreground",
        "transition-colors hover:bg-surface-raised",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      )}
      aria-label="Fechar"
    >
      <X size={16} aria-hidden />
    </button>
  );
}

/* ─────────────────────────────────────────────────────────────
   Shared overlay + body lock hook
───────────────────────────────────────────────────────────── */
function useDialogEffects(open: boolean, onClose: () => void) {
  const isTopmost = useOverlayStack(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isTopmost()) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
}

/* ═══════════════════════════════════════════════════════════
   DIALOG  (confirmação, formulários compactos)
═══════════════════════════════════════════════════════════ */
type DialogSize = "xs" | "sm" | "md" | "lg";

export type DialogProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  footer?: ReactNode;
  children?: ReactNode;
  size?: DialogSize;
  hideCloseButton?: boolean;
  className?: string;
  overlayClassName?: string;
  /** Impede fechar clicando no overlay */
  disableBackdropClose?: boolean;
};

const dialogSizeMap: Record<DialogSize, string> = {
  xs: "max-w-xs",
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

export function Dialog({
  open,
  onClose,
  title,
  description,
  footer,
  children,
  size = "md",
  hideCloseButton,
  className,
  overlayClassName,
  disableBackdropClose,
}: DialogProps) {
  useDialogEffects(open, onClose);
  const titleId = useId();
  const descId = useId();

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      inert={!open}
      aria-hidden={open ? undefined : true}
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center p-4",
        open ? "pointer-events-auto" : "pointer-events-none",
      )}
    >
      <div
        className={cn(
          "absolute inset-0 bg-black/50 transition-opacity duration-200",
          open ? "opacity-100" : "opacity-0",
          overlayClassName,
        )}
        aria-hidden="true"
        onClick={disableBackdropClose ? undefined : onClose}
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descId : undefined}
        className={cn(
          "relative w-full overflow-hidden rounded-2xl",
          "border border-border bg-surface text-foreground shadow-2xl",
          "transition-all duration-200",
          open ? "opacity-100 scale-100" : "opacity-0 scale-95",
          dialogSizeMap[size],
          className,
        )}
      >
        {(title || description || !hideCloseButton) && (
          <header className="flex items-start justify-between gap-4 border-b border-border p-4 sm:p-6">
            <div className="space-y-1 min-w-0">
              {title && (
                <h2
                  id={titleId}
                  className="text-lg font-semibold text-foreground leading-snug"
                >
                  {title}
                </h2>
              )}
              {description && (
                <p id={descId} className="text-sm text-foreground-muted">
                  {description}
                </p>
              )}
            </div>
            {!hideCloseButton && <CloseButton onClick={onClose} />}
          </header>
        )}

        <div className="max-h-[70vh] overflow-auto p-4 sm:p-6">{children}</div>

        {footer && (
          <footer className="border-t border-border p-4 sm:p-6">{footer}</footer>
        )}
      </section>
    </div>,
    document.body,
  );
}

/* ═══════════════════════════════════════════════════════════
   MODAL  (conteúdo rico, telas completas)
═══════════════════════════════════════════════════════════ */
type ModalSize = "sm" | "md" | "lg" | "xl" | "full";
type ModalAlign = "center" | "top";

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  size?: ModalSize;
  align?: ModalAlign;
  hideCloseButton?: boolean;
  disableBackdropClose?: boolean;
  className?: string;
  overlayClassName?: string;
};

const modalSizeMap: Record<ModalSize, string> = {
  sm: "max-w-xl",
  md: "max-w-2xl",
  lg: "max-w-4xl",
  xl: "max-w-6xl",
  full: "max-w-[calc(100vw-2rem)]",
};

export function Modal({
  open,
  onClose,
  title,
  description,
  header,
  footer,
  children,
  size = "md",
  align = "center",
  hideCloseButton,
  disableBackdropClose,
  className,
  overlayClassName,
}: ModalProps) {
  useDialogEffects(open, onClose);
  const titleId = useId();
  const descId = useId();

  if (typeof document === "undefined") return null;

  const showHeader = header || title || description || !hideCloseButton;

  return createPortal(
    <div
      inert={!open}
      aria-hidden={open ? undefined : true}
      className={cn(
        "fixed inset-0 z-50 flex w-full justify-center p-4",
        align === "top" ? "items-start pt-16" : "items-center",
        open ? "pointer-events-auto" : "pointer-events-none",
      )}
    >
      <div
        className={cn(
          "absolute inset-0 bg-black/60 transition-opacity duration-200",
          open ? "opacity-100" : "opacity-0",
          overlayClassName,
        )}
        aria-hidden="true"
        onClick={disableBackdropClose ? undefined : onClose}
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descId : undefined}
        className={cn(
          "relative w-full overflow-hidden rounded-3xl",
          "border border-border bg-surface text-foreground shadow-2xl",
          "transition-all duration-200",
          open ? "opacity-100 scale-100" : "opacity-0 scale-95",
          modalSizeMap[size],
          className,
        )}
      >
        {showHeader && (
          <header className="flex items-start justify-between gap-4 border-b border-border p-4 sm:gap-6 sm:p-6">
            <div className="space-y-1 min-w-0">
              {header}
              {title && (
                <h2
                  id={titleId}
                  className="text-xl font-semibold text-foreground leading-snug"
                >
                  {title}
                </h2>
              )}
              {description && (
                <p id={descId} className="text-sm text-foreground-muted">
                  {description}
                </p>
              )}
            </div>
            {!hideCloseButton && <CloseButton onClick={onClose} />}
          </header>
        )}

        <div
          className={cn(
            "overflow-auto p-4 sm:p-6",
            "[&::-webkit-scrollbar]:w-1.5",
            "[&::-webkit-scrollbar-track]:bg-transparent",
            "[&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-thumb]:rounded-full",
            "hover:[&::-webkit-scrollbar-thumb]:bg-border-strong",
            showHeader ? "max-h-[75vh]" : "max-h-[90vh]",
          )}
        >
          {children}
        </div>

        {footer && (
          <footer className="border-t border-border p-4 sm:p-6">{footer}</footer>
        )}
      </section>
    </div>,
    document.body,
  );
}
