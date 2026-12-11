import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { Table, useTable } from "../src/ui/index.js";
import type { TableColumnDef } from "../src/ui/index.js";

const records = [
  { id: "4", name: "Caio" },
  { id: "2", name: "Bruna" },
  { id: "7", name: "Ana" },
];
const columns: TableColumnDef<(typeof records)[number]>[] = [
  { header: "Nome", field: "name", sortable: true, filterable: true },
];

test("a tabela local filtra, ordena, pagina e seleciona por ID", () => {
  const { result } = renderHook(() => useTable({
    data: records, columns, pageSize: 1, enableSelection: true, getRowId: (row) => row.id,
  }));
  act(() => result.current.actions.setFilter("name", "a"));
  act(() => result.current.actions.setSort("name"));
  expect(result.current.visibleData.map((row) => row.name)).toEqual(["Ana"]);
  act(() => result.current.selection.toggleRow(result.current.getRowId(records[2], 0)));
  act(() => result.current.actions.setPage(2));
  expect(result.current.visibleData.map((row) => row.name)).toEqual(["Bruna"]);
  expect([...result.current.selection.selectedRowIds]).toEqual(["7"]);
});

test("a tabela controlada exibe a página recebida e delega alterações", () => {
  const controls = {
    total: 21, page: 2, pageSize: 10,
    onPageChange: vi.fn(), onPageSizeChange: vi.fn(),
    onSortChange: vi.fn(), onFilterChange: vi.fn(),
  };
  const { result } = renderHook(() => useTable({ data: records, columns, serverSide: controls }));
  expect(result.current.visibleData).toBe(records);
  expect(result.current.pageState).toMatchObject({ page: 2, totalPages: 3, start: 11, end: 20 });
  act(() => {
    result.current.actions.setPage(3);
    result.current.actions.setPageSize(25);
    result.current.actions.setSort("name");
    result.current.actions.setFilter("name", "Ana");
  });
  expect(controls.onPageChange).toHaveBeenCalledWith(3);
  expect(controls.onPageSizeChange).toHaveBeenCalledWith(25);
  expect(controls.onSortChange).toHaveBeenCalledWith({ field: "name", direction: "asc" });
  expect(controls.onFilterChange).toHaveBeenCalledWith("name", "Ana");
});

test("desmarcar a página atual preserva a seleção na página anterior", () => {
  const showPage = (page: number) => (
    <Table.Root
      columns={columns}
      data={[records[page - 1]]}
      enableSelection
      getRowId={(row) => row.id}
      serverSide={{ total: 3, page, pageSize: 1, onPageChange: vi.fn(), onPageSizeChange: vi.fn() }}
    >
      <Table.Header />
      <Table.Body<(typeof records)[number]> />
    </Table.Root>
  );
  const { rerender } = render(showPage(1));
  fireEvent.click(screen.getByRole("checkbox", { name: "Selecionar linha" }));
  rerender(showPage(2));
  const all = screen.getByRole("checkbox", { name: "Selecionar todos" });
  fireEvent.click(all);
  fireEvent.click(all);
  expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "Selecionar linha" }).checked).toBe(false);
  rerender(showPage(1));
  expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "Selecionar linha" }).checked).toBe(true);
});
