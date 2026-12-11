import { useEffect, useRef, useState, type ComponentProps } from "react";
import { SearchIcon } from "lucide-react";
import { Input } from "../components/index.js";

type DebouncedSearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  debounceMs?: number;
} & Omit<ComponentProps<typeof Input>, "value" | "onChange" | "defaultValue">;

/**
 * DebouncedSearchInput - Campo de busca com estado local + debounce.
 *
 * O texto digitado vive num estado local para que o input continue
 * respondendo a cada tecla mesmo enquanto a query do pai está em voo. O valor
 * só sobe para `onChange` quando o usuário para de digitar, evitando uma
 * request por caractere.
 *
 * O `value` externo continua sendo a fonte da verdade: quando ele muda por um
 * motivo que não veio daqui (ex: "Limpar filtros"), o texto é sobrescrito.
 * Já o "eco" do nosso próprio `onChange` é ignorado, para não atropelar o que
 * o usuário digitou nesse meio tempo.
 *
 * @example
 * <DebouncedSearchInput
 *   value={filters.email ?? ""}
 *   onChange={(v) => handleFilterChange("email", v)}
 *   placeholder="Pesquisar por e-mail"
 * />
 */
export function DebouncedSearchInput({
  value,
  onChange,
  debounceMs = 400,
  placeholder = "Pesquisar",
  ...inputProps
}: DebouncedSearchInputProps) {
  const [term, setTerm] = useState(value);

  // Último valor que nós mesmos propagamos. Serve para distinguir o eco do pai
  // (ignorar) de uma mudança externa de verdade (sobrescrever).
  const propagatedRef = useRef(value);

  // O pai costuma passar uma arrow inline; guardar em ref evita que a mudança
  // de identidade da callback reinicie o timer do debounce a cada render.
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    if (value === propagatedRef.current) return;
    propagatedRef.current = value;
    setTerm(value);
  }, [value]);

  useEffect(() => {
    if (term === propagatedRef.current) return;

    const timer = setTimeout(() => {
      propagatedRef.current = term;
      onChangeRef.current(term);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [term, debounceMs]);

  return (
    <Input
      {...inputProps}
      type="search"
      value={term}
      onChange={(e) => setTerm(e.target.value)}
      placeholder={placeholder}
      leftElement={SearchIcon}
    />
  );
}
