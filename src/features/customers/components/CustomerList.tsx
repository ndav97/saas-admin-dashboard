import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { Eye } from 'lucide-react';
import { useMemo } from 'react';

import type { Customer } from '@/entities/customer/types';
import {
  customerPlanLabel,
  customerStatusPresentation,
  formatCustomerDate,
} from '@/features/customers/lib/customerPresentation';
import { Badge, Button } from '@/shared/ui';

type CustomerListProps = {
  customers: Customer[];
  onSelect: (customerId: string) => void;
};

const columnHelper = createColumnHelper<Customer>();

export function CustomerList({ customers, onSelect }: CustomerListProps) {
  const columns = useMemo(
    () => [
      columnHelper.accessor('name', {
        header: 'Cliente',
        cell: (info) => <CustomerIdentity customer={info.row.original} />,
      }),
      columnHelper.accessor('company', {
        header: 'Empresa',
        cell: (info) => <span className="block truncate">{info.getValue()}</span>,
      }),
      columnHelper.accessor('plan', {
        header: 'Plan',
        cell: (info) => <Badge>{customerPlanLabel[info.getValue()]}</Badge>,
      }),
      columnHelper.accessor('status', {
        header: 'Estado',
        cell: (info) => {
          const presentation = customerStatusPresentation[info.getValue()];

          return <Badge tone={presentation.tone}>{presentation.label}</Badge>;
        },
      }),
      columnHelper.accessor('createdAt', {
        header: 'Alta',
        cell: (info) => (
          <span className="whitespace-nowrap text-muted-foreground">
            {formatCustomerDate(info.getValue())}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Acciones',
        cell: (info) => <CustomerDetailButton customer={info.row.original} onSelect={onSelect} />,
      }),
    ],
    [onSelect],
  );
  const table = useReactTable({ data: customers, columns, getCoreRowModel: getCoreRowModel() });

  return (
    <>
      <div className="hidden overflow-hidden rounded-lg border border-border bg-card lg:block">
        <table className="w-full table-fixed text-left text-sm">
          <thead className="border-b border-border bg-muted/45 text-xs font-semibold uppercase text-muted-foreground">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th key={header.id} className="px-4 py-3 first:w-[28%] last:w-20" scope="col">
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border">
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className="cursor-pointer transition-colors hover:bg-muted/30"
                onClick={() => onSelect(row.original.id)}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3 align-middle text-foreground">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-border rounded-lg border border-border bg-card lg:hidden">
        {table.getRowModel().rows.map((row) => {
          const customer = row.original;
          const status = customerStatusPresentation[customer.status];

          return (
            <li key={row.id} className="space-y-3 p-4">
              <CustomerIdentity customer={customer} />
              <div className="flex min-w-0 items-center justify-between gap-3 text-sm text-muted-foreground">
                <p className="truncate">{customer.company}</p>
                <time className="shrink-0" dateTime={customer.createdAt}>
                  {formatCustomerDate(customer.createdAt)}
                </time>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <Badge>{customerPlanLabel[customer.plan]}</Badge>
                  <Badge tone={status.tone}>{status.label}</Badge>
                </div>
                <CustomerDetailButton customer={customer} onSelect={onSelect} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function CustomerDetailButton({ customer, onSelect }: { customer: Customer; onSelect: (id: string) => void }) {
  return (
    <Button
      aria-label={`Ver detalle de ${customer.name}`}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(customer.id);
      }}
      size="icon"
      title={`Ver detalle de ${customer.name}`}
      variant="ghost"
    >
      <Eye aria-hidden="true" className="h-4 w-4" />
    </Button>
  );
}

function CustomerIdentity({ customer }: { customer: Customer }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
      >
        {customerInitials(customer.name)}
      </span>
      <div className="min-w-0">
        <p className="truncate font-medium text-foreground">{customer.name}</p>
        <p className="truncate text-xs text-muted-foreground">{customer.email}</p>
      </div>
    </div>
  );
}

function customerInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}
