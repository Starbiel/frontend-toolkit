import { createCrudContext } from "@starbiel/frontend-core/crud";
import { createFormContext } from "@starbiel/frontend-core/forms";
import type { CadastroValues, Registro } from "./cadastro-schema";

export const [CrudProvider, useCadastroCrud] = createCrudContext<Registro>("Cadastro");
export const [FormProvider, useCadastroForm] = createFormContext<CadastroValues>("Cadastro", {
  nome: "",
  categoria: "",
});
