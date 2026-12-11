import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../internal/cn.js";
import type { LucideIcon } from "lucide-react";
import { ChevronDown } from "lucide-react";

const selectWrapperVariants = cva(
  [
    "flex items-center w-full rounded-lg border bg-background",
    "transition-shadow duration-150",
    "focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-0",
    "has-[:disabled]:opacity-50 has-[:disabled]:cursor-not-allowed",
  ].join(" "),
  {
    variants: {
      size: {
        sm: "h-8 px-2.5 text-xs gap-1.5",
        md: "h-10 px-3 text-sm gap-2",
        lg: "h-12 px-4 text-base gap-2.5",
      },
      status: {
        default: "border-input hover:border-border-strong",
        error:
          "border-destructive hover:border-destructive focus-within:ring-destructive/30",
        success:
          "border-success hover:border-success focus-within:ring-success/30",
        warning:
          "border-warning hover:border-warning focus-within:ring-warning/30",
      },
    },
    defaultVariants: {
      size: "md",
      status: "default",
    },
  },
);

export interface SelectProps
  extends
    Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "size">,
    VariantProps<typeof selectWrapperVariants> {
  leftElement?: React.ReactNode | LucideIcon;
  helperText?: string;
  errorMessage?: string;
  wrapperClassName?: string;
  placeholder?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className,
      wrapperClassName,
      size,
      status: statusProp,
      leftElement,
      helperText,
      errorMessage,
      id,
      children,
      placeholder,
      ...props
    },
    ref,
  ) => {
    const status = errorMessage ? "error" : statusProp;
    const helperId = id ? `${id}-helper` : undefined;

    const innerRef = React.useRef<HTMLSelectElement>(null);
    React.useImperativeHandle(ref, () => innerRef.current!, []);

    const handleWrapperClick = (event: React.MouseEvent<HTMLDivElement>) => {
      const select = innerRef.current;
      if (!select || select.disabled) return;
      // Clique direto no select já abre o dropdown nativamente
      if (event.target === select) return;

      select.focus();
      try {
        select.showPicker?.();
      } catch {
        // showPicker pode lançar em contextos não suportados; o focus já foi aplicado
      }
    };

    const iconSize = size === "sm" ? 14 : size === "lg" ? 18 : 16;

    const renderAddon = (el: React.ReactNode | LucideIcon) => {
      if (!el) return null;
      if (React.isValidElement(el)) return el;
      if (typeof el === "function" || (typeof el === "object" && el !== null)) {
        const Icon = el as React.ElementType;
        return (
          <Icon
            size={iconSize}
            className="shrink-0 text-foreground-subtle"
            aria-hidden
          />
        );
      }
      return el;
    };

    return (
      <div className={cn("flex flex-col gap-1.5 w-full", wrapperClassName)}>
        <div
          className={cn(
            selectWrapperVariants({ size, status }),
            "cursor-pointer",
          )}
          onClick={handleWrapperClick}
        >
          {leftElement && renderAddon(leftElement)}

          <select
            ref={innerRef}
            id={id}
            aria-describedby={helperId}
            aria-invalid={status === "error" || undefined}
            className={cn(
              "flex-1 min-w-0 bg-transparent outline-none text-foreground cursor-pointer",
              "appearance-none disabled:cursor-not-allowed",
              // Placeholder effect: quando nenhum valor real está selecionado
              "[&>option]:text-foreground [&>option[value='']]:text-foreground-subtle",
              className,
            )}
            {...props}
          >
            {placeholder && (
              <option value="" disabled hidden>
                {placeholder}
              </option>
            )}
            {children}
          </select>

          <ChevronDown
            size={iconSize}
            className="shrink-0 text-foreground-subtle pointer-events-none"
            aria-hidden
          />
        </div>

        {(errorMessage || helperText) && (
          <p
            id={helperId}
            className={cn(
              "text-xs leading-snug",
              errorMessage ? "text-destructive" : "text-foreground-muted",
            )}
          >
            {errorMessage ?? helperText}
          </p>
        )}
      </div>
    );
  },
);

Select.displayName = "Select";
