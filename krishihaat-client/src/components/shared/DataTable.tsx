import * as React from "react";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface DataTableColumn<T> {
  id: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  className?: string;
  headerClassName?: string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  /** Accessible region label used when the table scrolls horizontally. */
  label: string;
  caption?: React.ReactNode;
  /** Rendered instead of the table when `rows` is empty. */
  empty?: React.ReactNode;
  className?: string;
  wrapperClassName?: string;
}

/**
 * Shared semantic ledger table used across public orders, payments and admin
 * lists. The wrapper only becomes keyboard-scrollable while it overflows.
 */
export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  label,
  caption,
  empty,
  className,
  wrapperClassName,
}: DataTableProps<T>) {
  if (rows.length === 0 && empty) {
    return <>{empty}</>;
  }

  return (
    <Table
      wrapperLabel={label}
      wrapperClassName={cn(wrapperClassName)}
      className={cn(className)}
    >
      {caption ? <TableCaption>{caption}</TableCaption> : null}
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead key={column.id} className={column.headerClassName}>
              {column.header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={getRowKey(row)}>
            {columns.map((column) => (
              <TableCell key={column.id} className={column.className}>
                {column.cell(row)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
