import { z } from "zod";

export const cadastroSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome"),
  categoria: z.string().trim().min(1, "Escolha uma categoria"),
});

export type CadastroValues = z.input<typeof cadastroSchema>;
export type Registro = z.output<typeof cadastroSchema> & { id: string };
