import { TableBody } from "./body/TableBody.js";
import { TableCell } from "./body/TableCell.js";
import { TableRow } from "./body/TableRow.js";
import { TableFooter } from "./footer/TableFooter.js";
import { TablePagination } from "./footer/TablePagination.js";
import { TableHeader } from "./header/TableHeader.js";
import { createColumn } from "./header/TableColumn.js";
import { useTableContext } from "./root/TableContext.js";
import { TableRoot } from "./root/TableRoot.js";
import { useTable } from "./root/useTable.js";

export const Table = {
  Root: TableRoot,
  Header: TableHeader,
  Body: TableBody,
  Row: TableRow,
  Cell: TableCell,
  Footer: TableFooter,
  Pagination: TablePagination,
};

export {
  TableRoot,
  TableHeader,
  TableBody,
  TableRow,
  TableCell,
  TableFooter,
  TablePagination,
  createColumn,
  useTable,
  useTableContext,
};

export type {
  TableColumnDef,
  SortState,
  FilterState,
  PageState,
} from "./header/TableColumn.js";
export type { UseTableOptions } from "./root/useTable.js";
export type { SelectionState, TableContextValue } from "./root/TableContext.js";
