import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, test } from "vitest";
import App from "../src/App";

test("cria e edita registros na mesma tabela e reabre o formulário vazio", () => {
  render(<MemoryRouter initialEntries={["/cadastro"]}><App /></MemoryRouter>);
  const table = screen.getByRole("table");
  expect(within(table).getByRole("columnheader", { name: "Nome" })).toBeDefined();
  expect(within(table).getByRole("columnheader", { name: "Categoria" })).toBeDefined();
  expect(within(table).queryByRole("checkbox")).toBeNull();
  expect(within(table).queryByRole("textbox")).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Novo registro" }));
  let dialog = screen.getByRole("dialog", { name: "Novo registro" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Salvar" }));
  expect(within(dialog).getByText("Informe o nome")).toBeDefined();
  expect(within(table).getAllByRole("row")).toHaveLength(3);

  fireEvent.change(within(dialog).getByRole("textbox", { name: "Nome" }), { target: { value: " Caderno " } });
  fireEvent.change(within(dialog).getByRole("combobox", { name: "Categoria" }), { target: { value: "Papelaria" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Salvar" }));
  expect(within(table).getByRole("cell", { name: "Caderno" })).toBeDefined();
  expect(screen.queryByRole("dialog")).toBeNull();

  fireEvent.click(within(table).getByRole("button", { name: "Editar Caderno" }));
  dialog = screen.getByRole("dialog", { name: "Editar registro" });
  const name = within(dialog).getByRole<HTMLInputElement>("textbox", { name: "Nome" });
  expect(name.value).toBe("Caderno");
  fireEvent.change(name, { target: { value: "Caderno A5" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Salvar" }));
  expect(within(table).getByRole("cell", { name: "Caderno A5" })).toBeDefined();
  expect(within(table).queryByRole("cell", { name: "Caderno" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Novo registro" }));
  dialog = screen.getByRole("dialog", { name: "Novo registro" });
  expect(within(dialog).getByRole<HTMLInputElement>("textbox", { name: "Nome" }).value).toBe("");
  expect(within(dialog).queryByText("Informe o nome")).toBeNull();
});

test("a ação Novo do campo permite cadastrar e selecionar uma categoria", () => {
  render(<MemoryRouter initialEntries={["/cadastro"]}><App /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "Novo registro" }));
  const dialog = screen.getByRole("dialog", { name: "Novo registro" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Criar categoria" }));
  fireEvent.change(within(dialog).getByRole("textbox", { name: "Nome da categoria" }), {
    target: { value: "Presentes" },
  });
  fireEvent.click(within(dialog).getByRole("button", { name: "Adicionar categoria" }));
  expect(within(dialog).getByRole<HTMLSelectElement>("combobox", { name: "Categoria" }).value).toBe("Presentes");
});
