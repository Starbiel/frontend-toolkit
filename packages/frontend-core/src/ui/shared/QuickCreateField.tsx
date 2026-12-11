import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { Button } from "../components/index.js";

interface QuickCreateFieldProps {
  label?: string;
  required?: boolean;
  /** undefined ⇒ sem botão "+ Novo" (gate de role feito pelo caller) */
  onCreate?: () => void;
  createLabel?: string;
  /** lista carregada e vazia */
  isEmpty?: boolean;
  emptyHint?: string;
  children: ReactNode;
}

export function QuickCreateField({
  label,
  required,
  onCreate,
  createLabel = "Novo",
  isEmpty,
  emptyHint,
  children,
}: QuickCreateFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-sm font-medium">
          {label} {required && "*"}
        </label>
      )}

      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">{children}</div>
        {onCreate && (
          <Button
            type="button"
            variant="outline"
            size="md"
            className="shrink-0"
            leftIcon={<Plus size={14} aria-hidden />}
            onClick={onCreate}
            aria-label={createLabel}
          >
            {createLabel}
          </Button>
        )}
      </div>

      {isEmpty && onCreate && (
        <span className="text-xs text-foreground-muted">
          {emptyHint ?? "Nenhum registro cadastrado ainda."}{" "}
          <button
            type="button"
            onClick={onCreate}
            className="text-primary underline-offset-2 hover:underline font-medium"
          >
            Criar agora
          </button>
        </span>
      )}
    </div>
  );
}
