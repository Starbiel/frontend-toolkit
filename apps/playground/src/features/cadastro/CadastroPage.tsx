import { Button, Dialog, PageHeader, Table, createColumn } from "@starbiel/frontend-core/ui";
import { useState } from "react";
import { CadastroForm } from "./CadastroForm";
import { CrudProvider, FormProvider, useCadastroCrud } from "./cadastro-contexts";
import type { CadastroValues, Registro } from "./cadastro-schema";

const columns = [
  createColumn<Registro>({ field: "nome", header: "Nome" }),
  createColumn<Registro>({ field: "categoria", header: "Categoria" }),
];
const initialRecords: Registro[] = [
  { id: "estojo", nome: "Estojo", categoria: "Papelaria" },
  { id: "garrafa", nome: "Garrafa", categoria: "Acessórios" },
];

function Cadastro() {
  const crud = useCadastroCrud();
  const [records, setRecords] = useState(initialRecords);
  const [categories, setCategories] = useState(["Papelaria", "Acessórios"]);
  const selected = crud.selectedItem;

  function addCategory(name: string) {
    const existing = categories.find((category) => category.localeCompare(name, "pt-BR", { sensitivity: "base" }) === 0);
    if (existing) return existing;
    setCategories((current) => [...current, name]);
    return name;
  }

  function save(values: CadastroValues) {
    if (selected) {
      setRecords((current) => current.map((record) =>
        record.id === selected.id ? { ...values, id: record.id } : record,
      ));
    } else {
      const record = { ...values, id: crypto.randomUUID() };
      setRecords((current) => [...current, record]);
    }
    crud.handleClose();
  }

  return (
    <section>
      <PageHeader
        title="Cadastro de itens"
        subtitle="Crie e edite registros com categorias. As alterações ficam nesta sessão."
        actions={<Button onClick={crud.handleCreate}>Novo registro</Button>}
      />
      <Table.Root columns={columns} data={records} getRowId={(row) => row.id} pageSize={Number.MAX_SAFE_INTEGER}>
        <Table.Header showActionsColumn />
        <Table.Body<Registro> renderActions={(row) => (
          <Button size="sm" variant="outline" aria-label={`Editar ${row.nome}`} onClick={() => crud.handleEdit(row)}>
            Editar
          </Button>
        )} />
      </Table.Root>
      {crud.isFormOpen && (
        <Dialog open onClose={crud.handleClose} title={selected ? "Editar registro" : "Novo registro"}>
          <FormProvider key={selected?.id ?? "new"} initialValues={selected}>
            <CadastroForm
              categories={categories}
              onAddCategory={addCategory}
              onSave={save}
              onCancel={crud.handleClose}
            />
          </FormProvider>
        </Dialog>
      )}
    </section>
  );
}

export function CadastroPage() {
  return <CrudProvider><Cadastro /></CrudProvider>;
}
