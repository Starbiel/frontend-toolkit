import type { ReactNode } from "react";
import { useEffect, useId, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { Check } from "lucide-react";
import { cn } from "../internal/cn.js";

/* ─────────────────────────────────────────────────────────────
   Types
───────────────────────────────────────────────────────────── */
type DropdownPlacement =
  | "bottom-start"
  | "bottom-end"
  | "top-start"
  | "top-end";

export type DropdownItem = {
  type?: "item";
  label: string;
  description?: string;
  Icon?: LucideIcon;
  onSelect?: () => void;
  disabled?: boolean;
  danger?: boolean;
  /** Exibe check mark (para menus de seleção) */
  checked?: boolean;
  /** Atalho de teclado exibido à direita */
  shortcut?: string;
};

export type DropdownDivider = {
  type: "divider";
};

export type DropdownSectionHeader = {
  type: "section";
  label: string;
};

export type DropdownEntry =
  | DropdownItem
  | DropdownDivider
  | DropdownSectionHeader;

export type DropdownProps = {
  trigger: (args: {
    open: boolean;
    toggle: () => void;
    close: () => void;
  }) => ReactNode;
  items: DropdownEntry[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  placement?: DropdownPlacement;
  elevation?: "sm" | "md" | "lg";
  width?: "auto" | "sm" | "md" | "lg" | "trigger";
  className?: string;
  menuClassName?: string;
};

/* ─────────────────────────────────────────────────────────────
   Component
───────────────────────────────────────────────────────────── */
export function Dropdown({
  trigger,
  items,
  open: controlledOpen,
  onOpenChange,
  placement = "bottom-start",
  elevation = "md",
  width = "auto",
  className,
  menuClassName,
}: DropdownProps) {
  const isControlled = controlledOpen !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = isControlled ? controlledOpen : uncontrolledOpen;

  const triggerRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const labelId = useId();

  const toggle = () => {
    const next = !open;
    if (!isControlled) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  const close = () => {
    if (!open) return;
    if (!isControlled) setUncontrolledOpen(false);
    onOpenChange?.(false);
  };

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || triggerRef.current?.contains(t))
        return;
      close();
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const shadowMap = {
    sm: "shadow-md",
    md: "shadow-xl",
    lg: "shadow-2xl",
  } as const;
  const widthMap = {
    auto: "min-w-[12rem]",
    sm: "w-40",
    md: "w-56",
    lg: "w-72",
    trigger: "w-full",
  } as const;

  const positionMap: Record<DropdownPlacement, string> = {
    "bottom-start": "left-0 top-full mt-1.5",
    "bottom-end": "right-0 top-full mt-1.5",
    "top-start": "left-0 bottom-full mb-1.5 origin-bottom",
    "top-end": "right-0 bottom-full mb-1.5 origin-bottom",
  };

  const menuClasses = cn(
    "absolute z-50 rounded-xl border border-border bg-surface text-foreground",
    shadowMap[elevation],
    widthMap[width],
    positionMap[placement],
    "overflow-hidden",
    "transition-all duration-150 ease-out",
    open
      ? "pointer-events-auto scale-100 opacity-100 translate-y-0"
      : "pointer-events-none scale-95 opacity-0 -translate-y-1",
    menuClassName,
  );

  return (
    <div ref={triggerRef} className={cn("relative inline-flex", className)}>
      {trigger({ open, toggle, close })}

      <div
        ref={menuRef}
        role="menu"
        aria-labelledby={labelId}
        className={menuClasses}
      >
        <ul className="py-1.5" id={labelId}>
          {items.map((entry, index) => {
            /* Divider */
            if (entry.type === "divider") {
              return (
                <li
                  key={`dd-${index}`}
                  role="separator"
                  className="my-1 h-px bg-border mx-2"
                />
              );
            }

            /* Section header */
            if (entry.type === "section") {
              return (
                <li
                  key={`ds-${index}`}
                  className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-widest text-foreground-subtle select-none"
                >
                  {entry.label}
                </li>
              );
            }

            /* Item */
            const item = entry as DropdownItem;
            return (
              <li key={`di-${index}`} className="px-1.5">
                <button
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  onClick={() => {
                    if (item.disabled) return;
                    item.onSelect?.();
                    close();
                  }}
                  className={cn(
                    "flex w-full items-start gap-3 px-2.5 py-2 rounded-lg text-left text-sm transition-colors cursor-pointer",
                    item.disabled
                      ? "cursor-not-allowed text-foreground-subtle opacity-50"
                      : "hover:bg-surface-raised",
                    item.danger
                      ? "text-destructive hover:bg-destructive-subtle"
                      : "text-foreground",
                  )}
                >
                  {/* Left: icon or check */}
                  <span className="mt-0.5 w-4 shrink-0">
                    {item.checked !== undefined ? (
                      item.checked ? (
                        <Check size={14} aria-hidden />
                      ) : null
                    ) : item.Icon ? (
                      <item.Icon size={15} aria-hidden />
                    ) : null}
                  </span>

                  <span className="flex flex-1 flex-col min-w-0">
                    <span className="font-medium leading-snug">
                      {item.label}
                    </span>
                    {item.description && (
                      <span className="text-xs text-foreground-subtle leading-snug mt-0.5 truncate">
                        {item.description}
                      </span>
                    )}
                  </span>

                  {item.shortcut && (
                    <kbd className="shrink-0 text-[10px] text-foreground-subtle font-mono bg-surface-raised px-1.5 py-0.5 rounded border border-border">
                      {item.shortcut}
                    </kbd>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
