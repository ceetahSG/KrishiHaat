import * as React from "react";
import { cn } from "@/lib/utils";
import { TableScroll } from "@/components/shared/TableScroll";

export interface TableProps extends React.ComponentProps<"table"> {
  wrapperClassName?: string;
  /** Accessible label used when the table wrapper overflows horizontally. */
  wrapperLabel?: string;
}

function Table({
  className,
  wrapperClassName,
  wrapperLabel,
  ...props
}: TableProps) {
  return (
    <TableScroll
      label={wrapperLabel}
      className={cn("w-full", wrapperClassName)}
    >
      <table
        data-slot="table"
        className={cn("data-table", className)}
        {...props}
      />
    </TableScroll>
  );
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return <thead data-slot="table-header" className={className} {...props} />;
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" className={className} {...props} />;
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t border-border bg-harvest-husk/50 font-medium",
        className,
      )}
      {...props}
    />
  );
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return <tr data-slot="table-row" className={className} {...props} />;
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th data-slot="table-head" scope="col" className={className} {...props} />
  );
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return <td data-slot="table-cell" className={className} {...props} />;
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-3 text-xs text-harvest-ink-faint", className)}
      {...props}
    />
  );
}

export {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
};
