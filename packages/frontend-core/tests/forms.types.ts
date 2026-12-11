import type { FormContextType } from "../src/forms/index.js";

declare const form: FormContextType<{ nome: string; ativo: boolean }>;
form.handleChange("nome", "Ana");
// @ts-expect-error O valor precisa corresponder ao tipo do campo.
form.handleChange("ativo", "sim");
