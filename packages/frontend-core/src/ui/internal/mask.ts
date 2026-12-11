export type InputMaskType =
  | "cpf"
  | "cnpj"
  | "phone"
  | "currency"
  | "plate"
  | "money"
  | "renavam"
  | "rntrc"
  | "crlv"
  | "cep"
  | "cnh";

export function onlyDigits(value: string) {
  if (!value) return "";

  return value.replace(/\D/g, "");
}

export function formatCPF(value: string) {
  const v = onlyDigits(value).slice(0, 11);
  return v
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

export function formatCNPJ(value: string) {
  const v = onlyDigits(value).slice(0, 14);

  return v.replace(
    /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{0,2})$/,
    (_, p1, p2, p3, p4, p5) => `${p1}.${p2}.${p3}/${p4}${p5 ? `-${p5}` : ""}`,
  );
}

export function formatPhone(value: string) {
  const v = onlyDigits(value).slice(0, 11);
  return v.replace(/^(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
}

export function formatCurrency(value: string) {
  const digits = onlyDigits(value);
  const number = (Number(digits) / 100).toFixed(2);
  return number.replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/**
 * Formata um valor numérico (em reais) como moeda BRL.
 * Diferente de formatCurrency, que é máscara de INPUT (trata a string
 * como centavos digitados), esta recebe o valor real: 150.5 → "R$ 150,50".
 */
export function formatMoney(value: number | string) {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function formatPlate(value: string) {
  const v = value
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 7);

  if (v.length > 3) {
    return `${v.slice(0, 3)}-${v.slice(3)}`;
  }

  return v;
}

export function formatRenavam(value: string) {
  const v = onlyDigits(value).slice(0, 11);

  return v
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{6})(\d)/, "$1.$2.$3");
}

export function formatRNTRC(value: string) {
  const v = onlyDigits(value).slice(0, 8);

  return v
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3");
}

export function formatCRLV(value: string) {
  const v = onlyDigits(value).slice(0, 11);

  return v
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3");
}

export function formatCEP(value: string) {
  const v = onlyDigits(value).slice(0, 8);
  return v.replace(/^(\d{5})(\d)/, "$1-$2");
}

export function formatCNH(value: string) {
  return onlyDigits(value).slice(0, 11);
}

export function applyMask(value: string, mask?: InputMaskType) {
  if (!mask) return value;

  switch (mask) {
    case "cpf":
      return formatCPF(value);
    case "cnpj":
      return formatCNPJ(value);
    case "phone":
      return formatPhone(value);
    case "currency":
      return formatCurrency(value);
    case "plate":
      return formatPlate(value);
    case "renavam":
      return formatRenavam(value);
    case "rntrc":
      return formatRNTRC(value);
    case "crlv":
      return formatCRLV(value);
    case "cep":
      return formatCEP(value);
    case "cnh":
      return formatCNH(value);
    case "money":
      return formatCurrency(value);
    default:
      return value;
  }
}

export function formatDate(
  dateString: string | Date | null,
  dateTime = false,
  gmtBased = false,
) {
  if (!dateString) return "-";

  const dateFinal =
    typeof dateString === "string" ? new Date(dateString) : dateString;

  if (dateTime) {
    const options: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: gmtBased ? "UTC" : "America/Sao_Paulo",
    };
    return dateFinal.toLocaleDateString("pt-BR", options);
  }

  return dateFinal.toLocaleDateString("pt-BR", {
    timeZone: gmtBased ? "UTC" : "America/Sao_Paulo",
  });
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("pt-BR").format(value);
}
