import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import * as ui from "../src/ui/index.js";

test("exporta primitivas, composições e a tabela pelo catálogo público", () => {
  const expected = [
    "Alert", "AlertTitle", "AlertDescription", "Avatar", "AvatarGroup", "Badge", "Box",
    "Breadcrumbs", "Button", "Card", "CardHeader", "CardTitle", "CardDescription",
    "CardContent", "CardFooter", "CardSection", "Dialog", "Modal", "Drawer", "Dropdown",
    "IconButton", "Input", "Label", "Link", "Option", "Separator", "Textarea",
    "Typography", "Autocomplete", "Tabs", "Tab", "TabList", "TabPanel", "Table",
    "TableRoot", "TableHeader", "TableBody", "TableRow", "TableCell", "TablePagination",
    "TableFooter", "Grid", "Select", "ResponsiveView", "Skeleton", "CardKPIs",
    "DebouncedSearchInput", "InfiniteScrollList", "InfoRow", "KpiCard", "LoadingSpin",
    "PageContainer", "PageHeader", "QueryFeedback", "QuickCreateField", "SelectUF",
    "TableSkeleton",
  ];

  expect(Object.keys(ui)).toEqual(expect.arrayContaining(expected));
});

test("SelectUF reconhece siglas minúsculas e oferece as 27 opções", () => {
  render(<ui.SelectUF value="sp" onChange={vi.fn()} showStateName required />);
  expect(screen.getByRole<HTMLSelectElement>("combobox").value).toBe("SP");
  expect(screen.getByRole("option", { name: "SP - São Paulo" })).toBeDefined();
  expect(screen.getAllByRole("option")).toHaveLength(27);
});

test("QuickCreateField exibe a ação quando a feature fornece o callback", () => {
  const onCreate = vi.fn();
  const { rerender } = render(<ui.QuickCreateField><input /></ui.QuickCreateField>);
  expect(screen.queryByRole("button", { name: "Novo" })).toBeNull();
  rerender(<ui.QuickCreateField onCreate={onCreate}><input /></ui.QuickCreateField>);
  fireEvent.click(screen.getByRole("button", { name: "Novo" }));
  expect(onCreate).toHaveBeenCalledTimes(1);
});
