import * as React from "react";
import { cn } from "../../internal/cn.js";
import { useAutocomplete, type UseAutocompleteProps } from "./useAutocomplete.js";

interface AutocompleteProps<T> extends UseAutocompleteProps<T> {
  renderInput: (
    props: React.InputHTMLAttributes<HTMLInputElement> &
      Record<string, unknown>,
  ) => React.ReactNode;
  renderOption?: (option: T, state: { active: boolean }) => React.ReactNode;
  loadingText?: string;
  noOptionsText?: string;
  errorMessage?: string;
  menuClassName?: string;
  optionClassName?: string;
  className?: string;
}

export function Autocomplete<T>({
  renderInput,
  renderOption,
  loadingText = "Carregando...",
  noOptionsText = "Nenhum resultado",
  errorMessage,
  menuClassName,
  optionClassName,
  className,
  ...hookProps
}: AutocompleteProps<T>) {
  const {
    id,
    rootRef,
    listRef,
    inputValue,
    open,
    activeIndex,
    loading,
    disabled,
    setInputValue,
    setOpen,
    setActiveIndex,
    handleKeyDown,
    handleScroll,
    selectOption,
    filteredOptions,
    getOptionLabel,
  } = useAutocomplete(hookProps);

  // Fecha ao clicar fora do componente
  React.useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open, rootRef, setOpen]);

  const showMenu = open && !disabled;
  const isEmpty = !loading && filteredOptions.length === 0;

  return (
    <div ref={rootRef} className={cn("relative w-full", className)}>
      {renderInput({
        id,
        role: "combobox",
        "aria-expanded": open,
        "aria-controls": `${id}-listbox`,
        "aria-autocomplete": "list",
        "aria-activedescendant":
          activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined,
        "aria-invalid": Boolean(errorMessage) || undefined,
        value: inputValue,
        disabled,
        errorMessage,
        onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
          setInputValue(e.target.value);
          setOpen(true);
        },
        onKeyDown: handleKeyDown,
        onFocus: () => setOpen(true),
        // Não fecha no onBlur do input pq o click no item dispara blur antes do onClick
        // O fechamento fica por conta do pointerdown fora do rootRef
      })}

      {/* Dropdown */}
      <div
        role="presentation"
        className={cn(
          "absolute left-0 right-0 z-50 mt-0.5",
          "rounded-lg border border-border bg-background text-foreground shadow-lg",
          "transition-all duration-150 ease-out origin-top",
          showMenu
            ? "pointer-events-auto scale-100 opacity-100"
            : "pointer-events-none scale-95 opacity-0",
          menuClassName,
        )}
      >
        <ul
          id={`${id}-listbox`}
          ref={listRef}
          role="listbox"
          onScroll={handleScroll}
          className="max-h-60 overflow-y-auto p-1"
        >
          {/* Estado de loading */}
          {loading && (
            <li className="flex items-center px-3 py-2 text-sm text-muted-foreground select-none">
              {loadingText}
            </li>
          )}

          {/* Estado vazio */}
          {isEmpty && (
            <li className="flex items-center px-3 py-2 text-sm text-muted-foreground select-none">
              {noOptionsText}
            </li>
          )}

          {/* Opções */}
          {!loading &&
            filteredOptions.map((option, index) => {
              const active = index === activeIndex;
              const content = renderOption
                ? renderOption(option, { active })
                : getOptionLabel(option);

              return (
                <li key={index} role="presentation" className="w-full">
                  <button
                    type="button"
                    id={`${id}-option-${index}`}
                    role="option"
                    aria-selected={active}
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseDown={(e) => e.preventDefault()} // evita blur no input
                    onClick={() => {
                      selectOption(option);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md px-3 py-2",
                      "text-left text-sm transition-colors cursor-pointer",
                      "focus:outline-none",
                      active
                        ? "text-accent-foreground bg-gray-200"
                        : "text-foreground hover:bg-accent hover:text-accent-foreground",
                      optionClassName,
                    )}
                  >
                    {content}
                  </button>
                </li>
              );
            })}
        </ul>
      </div>

      {/* Mensagem de erro (fora do Input para não duplicar quando Input já exibe) */}
      {errorMessage && (
        <p className="mt-1.5 text-xs leading-snug text-destructive">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
