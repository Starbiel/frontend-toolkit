import * as React from "react";
import { useState } from "react";
import { cn } from "../internal/cn.js";
import { ChevronRight, MoreHorizontal } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type BreadcrumbItem = {
  label: string;
  href?: string;
  icon?: LucideIcon;
  current?: boolean;
};

export interface BreadcrumbsProps extends React.HTMLAttributes<HTMLElement> {
  items?: BreadcrumbItem[];
  separator?: React.ReactNode;
  maxItems?: number;
  ariaLabel?: string;
  listClassName?: string;
  linkComponent?: React.ElementType;
}

export function Breadcrumbs({
  items,
  separator,
  maxItems,
  ariaLabel = "Navegação",
  className,
  listClassName,
  linkComponent,
  children,
  ...props
}: BreadcrumbsProps) {
  const [expanded, setExpanded] = useState(false);

  const defaultSeparator = separator ?? (
    <ChevronRight size={14} className="text-foreground-subtle" aria-hidden />
  );

  if (items) {
    const shouldCollapse = !expanded && maxItems && items.length > maxItems;
    let rendered: typeof items;

    if (shouldCollapse && maxItems) {
      rendered = [
        ...items.slice(0, 1),
        { label: "...", href: undefined, icon: undefined },
        ...items.slice(items.length - (maxItems - 1)),
      ];
    } else {
      rendered = items;
    }

    const LinkComponent = linkComponent ?? "a";

    return (
      <nav
        aria-label={ariaLabel}
        className={cn("text-sm", className)}
        {...props}
      >
        <ol className={cn("flex flex-wrap items-center gap-1", listClassName)}>
          {rendered.map((item, index) => {
            const isCollapsedIndicator = item.label === "...";
            const isLast = index === rendered.length - 1;
            const Icon = item.icon;

            return (
              <React.Fragment key={`bc-${index}`}>
                <li className="inline-flex items-center">
                  {isCollapsedIndicator ? (
                    <button
                      type="button"
                      onClick={() => setExpanded(true)}
                      aria-label="Expandir navegação"
                      className={cn(
                        "inline-flex items-center justify-center h-6 w-6 rounded",
                        "text-foreground-muted hover:text-foreground hover:bg-surface-raised",
                        "transition-colors",
                      )}
                    >
                      <MoreHorizontal size={14} />
                    </button>
                  ) : item.href && !item.current ? (
                    <LinkComponent
                      href={item.href}
                      className={cn(
                        "inline-flex items-center gap-1 rounded px-1 py-0.5",
                        "text-foreground-muted hover:text-foreground",
                        "transition-colors hover:underline underline-offset-2",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      )}
                    >
                      {Icon && <Icon size={13} aria-hidden />}
                      {item.label}
                    </LinkComponent>
                  ) : (
                    <span
                      aria-current={item.current ? "page" : undefined}
                      className={cn(
                        "inline-flex items-center gap-1 px-1 py-0.5",
                        isLast
                          ? "text-foreground font-medium"
                          : "text-foreground-muted",
                      )}
                    >
                      {Icon && <Icon size={13} aria-hidden />}
                      {item.label}
                    </span>
                  )}
                </li>

                {!isLast && (
                  <li aria-hidden className="text-foreground-subtle">
                    {defaultSeparator}
                  </li>
                )}
              </React.Fragment>
            );
          })}
        </ol>
      </nav>
    );
  }

  const childArray = React.Children.toArray(children).filter(Boolean);
  return (
    <nav aria-label={ariaLabel} className={cn("text-sm", className)} {...props}>
      <ol
        className={cn(
          "flex flex-wrap items-center gap-1 text-foreground-muted",
          listClassName,
        )}
      >
        {childArray.map((child, index) => (
          <React.Fragment key={`bc-c-${index}`}>
            <li className="inline-flex items-center">{child}</li>
            {index < childArray.length - 1 && (
              <li aria-hidden className="mx-0.5">
                {defaultSeparator}
              </li>
            )}
          </React.Fragment>
        ))}
      </ol>
    </nav>
  );
}
