import { createFormContext } from "@starbiel/frontend-core/forms";
import { Button, Card, CardContent, Input, Label, PageHeader } from "@starbiel/frontend-core/ui";
import { useState, type FormEvent } from "react";
import { toast } from "react-toastify";
import { z } from "zod";

const schema = z.object({ nome: z.string().trim().min(1, "Informe o nome") });
const [FormProvider, useForm] = createFormContext<z.input<typeof schema>>("Exemplo", { nome: "" });

function ExemploForm() {
  const form = useForm();
  const [savedName, setSavedName] = useState("");

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.validate(schema)) return;
    const { nome } = schema.parse(form.formData);
    setSavedName(nome);
    toast.success("Nome salvo");
  }

  return (
    <form className="space-y-5" onSubmit={save} noValidate>
      <div className="space-y-2">
        <Label htmlFor="example-name">Nome</Label>
        <Input
          id="example-name"
          value={form.formData.nome ?? ""}
          errorMessage={form.formErrors.nome}
          status={form.formErrors.nome ? "error" : "default"}
          onChange={(event) => form.handleChange("nome", event.target.value)}
        />
      </div>
      <Button type="submit">Salvar</Button>
      {savedName && <p role="status">Nome salvo: {savedName}</p>}
    </form>
  );
}

export function ExemploPage() {
  return (
    <section className="max-w-xl">
      <PageHeader title="Formulário de exemplo" subtitle="Um campo validado com o schema da aplicação." />
      <Card>
        <CardContent className="p-6">
          <FormProvider><ExemploForm /></FormProvider>
        </CardContent>
      </Card>
    </section>
  );
}
