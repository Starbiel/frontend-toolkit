import * as React from "react";
import { cn } from "../internal/cn.js";

export type OptionProps = React.OptionHTMLAttributes<HTMLOptionElement>;

/**
 * Substituto estilizado do elemento nativo `<option>`, para uso dentro do
 * `<Select>`.
 *
 * Como o dropdown do `<select>` é renderizado pelo navegador, apenas um
 * subconjunto de CSS é aplicável (cores de fundo e texto, principalmente).
 * As classes abaixo usam os tokens do tema, então o item acompanha
 * automaticamente os modos claro e escuro.
 *
 * @example
 * <Select placeholder="Selecione o motorista">
 *   {drivers.map((driver) => (
 *     <Option key={driver.id} value={driver.id}>
 *       {driver.name}
 *     </Option>
 *   ))}
 * </Select>
 */
export const Option = React.forwardRef<HTMLOptionElement, OptionProps>(
  ({ className, ...props }, ref) => {
    return (
      <option
        ref={ref}
        className={cn(
          "bg-surface text-foreground cursor-pointer",
          "checked:bg-primary-subtle checked:font-medium",
          "disabled:text-foreground-subtle",
          className,
        )}
        {...props}
      />
    );
  },
);

Option.displayName = "Option";
