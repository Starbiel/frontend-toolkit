import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../internal/cn.js";

const textareaVariants = cva(
  [
    "flex w-full rounded-lg border bg-background px-3 py-2.5 text-sm",
    "placeholder:text-foreground-subtle",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    "disabled:cursor-not-allowed disabled:opacity-50",
    "transition-shadow duration-150",
  ].join(" "),
  {
    variants: {
      status: {
        default: "border-input hover:border-border-strong",
        error: "border-destructive focus-visible:ring-destructive/30",
        success: "border-success focus-visible:ring-success/30",
        warning: "border-warning focus-visible:ring-warning/30",
      },
      resize: {
        none: "resize-none",
        vertical: "resize-y",
        horizontal: "resize-x",
        both: "resize",
      },
    },
    defaultVariants: {
      status: "default",
      resize: "vertical",
    },
  },
);

export interface TextareaProps
  extends
    React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    VariantProps<typeof textareaVariants> {
  helperText?: string;
  errorMessage?: string;
  showCount?: boolean;
  autoResize?: boolean;
  wrapperClassName?: string;
}

/* ─────────────────────────────────────────────────────────────
   Component
───────────────────────────────────────────────────────────── */
export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      className,
      wrapperClassName,
      status: statusProp,
      resize,
      helperText,
      errorMessage,
      showCount,
      autoResize,
      maxLength,
      id,
      value,
      defaultValue,
      onChange,
      ...props
    },
    ref,
  ) => {
    const [internalValue, setInternalValue] = React.useState(
      (defaultValue as string) ?? "",
    );
    const isControlled = value !== undefined;
    const currentValue = isControlled ? String(value) : internalValue;
    const charCount = currentValue.length;

    const status = errorMessage ? "error" : statusProp;
    const helperId = id ? `${id}-helper` : undefined;

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      if (!isControlled) setInternalValue(e.target.value);
      onChange?.(e);

      if (autoResize) {
        e.target.style.height = "auto";
        e.target.style.height = `${e.target.scrollHeight}px`;
      }
    };

    return (
      <div className={cn("flex flex-col gap-1.5 w-full", wrapperClassName)}>
        <textarea
          ref={ref}
          id={id}
          value={value}
          defaultValue={defaultValue}
          maxLength={maxLength}
          aria-describedby={helperId}
          aria-invalid={status === "error" || undefined}
          onChange={handleChange}
          className={cn(
            textareaVariants({ status, resize: autoResize ? "none" : resize }),
            "min-h-20",
            className,
          )}
          {...props}
        />

        {(errorMessage || helperText || showCount) && (
          <div className={cn("flex items-center justify-between gap-2")}>
            <p
              id={helperId}
              className={cn(
                "text-xs leading-snug",
                errorMessage ? "text-destructive" : "text-foreground-muted",
              )}
            >
              {errorMessage ?? helperText}
            </p>

            {showCount && maxLength && (
              <span
                className={cn(
                  "text-xs tabular-nums shrink-0",
                  charCount >= maxLength
                    ? "text-destructive"
                    : "text-foreground-subtle",
                )}
              >
                {charCount}/{maxLength}
              </span>
            )}
          </div>
        )}
      </div>
    );
  },
);

Textarea.displayName = "Textarea";
