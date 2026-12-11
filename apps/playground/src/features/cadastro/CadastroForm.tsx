import { Button, Input, Label, Option, QuickCreateField, Select } from "@starbiel/frontend-core/ui";
import { useState, type FormEvent } from "react";
import { useCadastroForm } from "./cadastro-contexts";
import { cadastroSchema, type CadastroValues } from "./cadastro-schema";

interface CadastroFormProps {
  categories: string[];
  onAddCategory: (value: string) => string;
  onSave: (values: CadastroValues) => void;
  onCancel: () => void;
}

export function CadastroForm({ categories, onAddCategory, onSave, onCancel }: CadastroFormProps) {
  const form = useCadastroForm();
  const [newCategory, setNewCategory] = useState<string | null>(null);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.validate(cadastroSchema)) return;
    onSave(cadastroSchema.parse(form.formData));
  }

  function addCategory() {
    const name = newCategory?.trim();
    if (!name) return;
    form.handleChange("categoria", onAddCategory(name));
    setNewCategory(null);
  }

  return (
    <form className="space-y-5" onSubmit={save} noValidate>
      <div className="space-y-2">
        <Label htmlFor="registro-nome">Nome</Label>
        <Input
          id="registro-nome"
          value={form.formData.nome ?? ""}
          errorMessage={form.formErrors.nome}
          status={form.formErrors.nome ? "error" : "default"}
          onChange={(event) => form.handleChange("nome", event.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="registro-categoria">Categoria</Label>
        <QuickCreateField createLabel="Criar categoria" onCreate={() => setNewCategory("")}>
          <Select
            id="registro-categoria"
            placeholder="Escolha uma categoria"
            value={form.formData.categoria ?? ""}
            errorMessage={form.formErrors.categoria}
            status={form.formErrors.categoria ? "error" : "default"}
            onChange={(event) => form.handleChange("categoria", event.target.value)}
          >
            {categories.map((category) => <Option key={category} value={category}>{category}</Option>)}
          </Select>
        </QuickCreateField>
      </div>
      {newCategory !== null && (
        <div className="space-y-2 rounded-lg border border-border bg-surface-raised p-3">
          <Label htmlFor="categoria-nova">Nome da categoria</Label>
          <Input
            id="categoria-nova"
            value={newCategory}
            onChange={(event) => setNewCategory(event.target.value)}
          />
          <Button type="button" size="sm" onClick={addCategory} disabled={!newCategory.trim()}>
            Adicionar categoria
          </Button>
        </div>
      )}
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
        <Button type="submit">Salvar</Button>
      </div>
    </form>
  );
}
