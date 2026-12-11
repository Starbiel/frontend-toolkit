import { act, renderHook } from "@testing-library/react";
import { expect, test } from "vitest";
import { createCrudContext } from "../src/crud/index.js";

test("seleciona o registro e limpa o estado ao fechar cada operação", () => {
  const item = { id: "1", nome: "Ana" };
  const [Provider, useCrud] = createCrudContext<typeof item>("Cadastro");
  const { result } = renderHook(useCrud, { wrapper: Provider });

  act(() => result.current.handleCreate());
  expect(result.current.isFormOpen).toBe(true);
  expect(result.current.selectedItem).toBeUndefined();
  act(() => result.current.handleClose());

  for (const [action, flag] of [
    ["handleEdit", "isFormOpen"],
    ["handleDelete", "isDeleteDialogOpen"],
    ["handleDetailView", "isDetailViewOpen"],
  ] as const) {
    act(() => result.current[action](item));
    expect(result.current[flag]).toBe(true);
    expect(result.current.selectedItem).toBe(item);
    act(() => result.current.handleClose());
    expect(result.current[flag]).toBe(false);
    expect(result.current.selectedItem).toBeUndefined();
  }
});

test("identifica o contexto de CRUD quando o provider está ausente", () => {
  const [, useCrud] = createCrudContext("Cadastro");
  expect(() => renderHook(useCrud)).toThrow("Cadastro");
});
