import { Eye } from 'lucide-react';

import type { InvoiceRecord } from '@/entities/invoice/types';
import {
  billingStatusPresentation,
  formatBillingDate,
  formatInvoiceAmount,
} from '@/features/billing/lib/billingPresentation';
import { Badge, Button } from '@/shared/ui';

export function InvoiceList({
  onSelect,
  records,
}: {
  onSelect: (invoiceId: string) => void;
  records: InvoiceRecord[];
}) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-lg border border-border bg-card lg:block">
        <table className="w-full table-fixed text-left text-sm">
          <thead className="border-b border-border bg-muted/45 text-xs font-semibold uppercase text-muted-foreground">
            <tr>
              <th className="w-[14%] px-4 py-3">Factura</th>
              <th className="w-[24%] px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Importe</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">Emision</th>
              <th className="px-4 py-3">Vencimiento</th>
              <th className="w-20 px-4 py-3">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {records.map((record) => {
              const status = billingStatusPresentation[record.invoice.status];
              return (
                <tr
                  className="cursor-pointer transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/35"
                  key={record.invoice.id}
                  onClick={() => onSelect(record.invoice.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onSelect(record.invoice.id);
                    }
                  }}
                  tabIndex={0}
                >
                  <td className="px-4 py-3 font-medium">{record.invoice.id}</td>
                  <td className="px-4 py-3"><CustomerIdentity record={record} /></td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium">{formatInvoiceAmount(record.invoice.amount, record.invoice.currency)}</td>
                  <td className="px-4 py-3"><Badge tone={status.tone}>{status.label}</Badge></td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatBillingDate(record.invoice.issuedAt)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatBillingDate(record.invoice.dueAt)}</td>
                  <td className="px-4 py-3"><DetailButton onSelect={onSelect} record={record} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-border rounded-lg border border-border bg-card lg:hidden">
        {records.map((record) => {
          const status = billingStatusPresentation[record.invoice.status];
          return (
            <li
              className="cursor-pointer space-y-3 p-4 transition-colors hover:bg-muted/30"
              key={record.invoice.id}
              onClick={() => onSelect(record.invoice.id)}
            >
              <div className="flex items-start justify-between gap-3">
                <div><p className="font-medium">{record.invoice.id}</p><CustomerIdentity record={record} /></div>
                <Badge tone={status.tone}>{status.label}</Badge>
              </div>
              <p className="text-lg font-semibold">{formatInvoiceAmount(record.invoice.amount, record.invoice.currency)}</p>
              <div className="grid grid-cols-2 gap-3 text-xs text-muted-foreground">
                <p><span className="block">Emision</span>{formatBillingDate(record.invoice.issuedAt)}</p>
                <p><span className="block">Vencimiento</span>{formatBillingDate(record.invoice.dueAt)}</p>
              </div>
              <div className="flex justify-end"><DetailButton onSelect={onSelect} record={record} /></div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function CustomerIdentity({ record }: { record: InvoiceRecord }) {
  return (
    <div className="min-w-0">
      <p className="truncate font-medium text-foreground">{record.customer.name}</p>
      <p className="truncate text-xs text-muted-foreground">{record.customer.company}</p>
    </div>
  );
}

function DetailButton({ onSelect, record }: { onSelect: (id: string) => void; record: InvoiceRecord }) {
  return (
    <Button
      aria-label={`Ver factura ${record.invoice.id}`}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(record.invoice.id);
      }}
      size="icon"
      title={`Ver factura ${record.invoice.id}`}
      variant="ghost"
    >
      <Eye aria-hidden="true" className="h-4 w-4" />
    </Button>
  );
}
