import { Eye } from 'lucide-react';

import type { SubscriptionRecord } from '@/entities/subscription/types';
import {
  formatSubscriptionDate,
  subscriptionPlanLabel,
  subscriptionStatusPresentation,
} from '@/features/subscriptions/lib/subscriptionPresentation';
import { Avatar, Badge, Button } from '@/shared/ui';

export function SubscriptionList({
  onSelect,
  records,
}: {
  records: SubscriptionRecord[];
  onSelect: (subscriptionId: string) => void;
}) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-lg border border-border bg-card lg:block">
        <table className="w-full table-fixed text-left text-sm">
          <thead className="border-b border-border bg-muted/45 text-xs font-semibold uppercase text-muted-foreground">
            <tr>
              <th className="w-[30%] px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Plan</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">Asientos</th>
              <th className="px-4 py-3">Renovacion</th>
              <th className="w-20 px-4 py-3">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {records.map((record) => {
              const status = subscriptionStatusPresentation[record.subscription.status];
              return (
                <tr
                  className="cursor-pointer transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/35"
                  key={record.subscription.id}
                  onClick={() => onSelect(record.subscription.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onSelect(record.subscription.id);
                    }
                  }}
                  tabIndex={0}
                >
                  <td className="px-4 py-3"><CustomerIdentity record={record} /></td>
                  <td className="px-4 py-3"><Badge>{subscriptionPlanLabel[record.subscription.plan]}</Badge></td>
                  <td className="px-4 py-3"><Badge tone={status.tone}>{status.label}</Badge></td>
                  <td className="px-4 py-3">{record.subscription.seats}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatSubscriptionDate(record.subscription.renewsAt)}</td>
                  <td className="px-4 py-3"><DetailButton record={record} onSelect={onSelect} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-border rounded-lg border border-border bg-card lg:hidden">
        {records.map((record) => {
          const status = subscriptionStatusPresentation[record.subscription.status];
          return (
            <li
              className="cursor-pointer space-y-3 p-4 transition-colors hover:bg-muted/30"
              key={record.subscription.id}
              onClick={() => onSelect(record.subscription.id)}
            >
              <CustomerIdentity record={record} />
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{subscriptionPlanLabel[record.subscription.plan]}</Badge>
                <Badge tone={status.tone}>{status.label}</Badge>
                <span className="text-sm text-muted-foreground">{record.subscription.seats} asientos</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-muted-foreground">{formatSubscriptionDate(record.subscription.renewsAt)}</span>
                <DetailButton record={record} onSelect={onSelect} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function CustomerIdentity({ record }: { record: SubscriptionRecord }) {
  const initials = record.customer.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('');
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar alt={`Avatar de ${record.customer.name}`} fallback={initials} size="sm" />
      <div className="min-w-0">
        <p className="truncate font-medium text-foreground">{record.customer.name}</p>
        <p className="truncate text-xs text-muted-foreground">{record.customer.email}</p>
      </div>
    </div>
  );
}

function DetailButton({ record, onSelect }: { record: SubscriptionRecord; onSelect: (id: string) => void }) {
  return (
    <Button
      aria-label={`Ver suscripcion de ${record.customer.name}`}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(record.subscription.id);
      }}
      size="icon"
      title={`Ver suscripcion de ${record.customer.name}`}
      variant="ghost"
    >
      <Eye aria-hidden="true" className="h-4 w-4" />
    </Button>
  );
}
