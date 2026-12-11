import { useId, type ComponentProps } from "react";
import { Label, Option, Select } from "../components/index.js";
import { UF_LIST } from "../internal/uf.js";

type SelectProps = ComponentProps<typeof Select>;

type SelectUFProps = {
  value: string | null | undefined;
  onChange: (uf: string) => void;
  label?: string | null;
  required?: boolean;
  optional?: boolean;
  allowEmpty?: boolean;
  placeholderLabel?: string;
  showStateName?: boolean;
} & Omit<SelectProps, "value" | "onChange" | "children" | "placeholder">;

/**
 * SelectUF - Seletor das 27 unidades federativas do Brasil.
 *
 * Centraliza o que antes era repetido em cada formulário: a lista de UFs, o
 * texto do placeholder e a formatação "SP - São Paulo". O `onChange` entrega a
 * sigla direto (não o evento), no mesmo estilo do `DebouncedSearchInput`.
 *
 * O valor recebido é normalizado para maiúsculas antes de casar com as opções,
 * então um `"sp"` vindo da API ou de um formulário antigo continua aparecendo
 * selecionado.
 *
 * A mensagem de erro é delegada ao `errorMessage` do próprio `Select`, que já
 * pinta a borda e renderiza o texto — não envolva este componente num
 * `Typography` de erro à parte.
 *
 * @example
 * // Campo obrigatório dentro de um formulário
 * <SelectUF
 *   value={formData.state}
 *   onChange={(uf) => handleChange("state", uf)}
 *   errorMessage={formErrors.state}
 *   required
 * />
 *
 * @example
 * // Filtro de listagem: sem label, limpável e compacto
 * <SelectUF
 *   label={null}
 *   value={filters.originState ?? ""}
 *   onChange={(uf) => handleFilterChange("originState", uf)}
 *   placeholderLabel="Todas as UFs"
 *   showStateName={false}
 *   size="sm"
 * />
 */
export function SelectUF({
  value,
  onChange,
  label = "Estado (UF)",
  required,
  optional,
  allowEmpty,
  placeholderLabel = "Selecione",
  showStateName = true,
  id,
  ...selectProps
}: SelectUFProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  const selected = (value ?? "").toUpperCase();
  const isClearable = allowEmpty ?? !required;

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <Label htmlFor={selectId} required={required} optional={optional}>
          {label}
        </Label>
      )}

      <Select
        {...selectProps}
        id={selectId}
        value={selected}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        {...(isClearable ? {} : { placeholder: placeholderLabel })}
      >
        {isClearable && <Option value="">{placeholderLabel}</Option>}

        {UF_LIST.map((uf) => (
          <Option key={uf.value} value={uf.value}>
            {showStateName ? `${uf.value} - ${uf.label}` : uf.value}
          </Option>
        ))}
      </Select>
    </div>
  );
}
