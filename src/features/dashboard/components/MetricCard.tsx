import type { LucideIcon } from 'lucide-react';

import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui';

type MetricTone = 'primary' | 'success' | 'warning' | 'info';

type MetricCardProps = {
  label: string;
  value: string;
  context: string;
  icon: LucideIcon;
  tone?: MetricTone;
};

const toneClassName: Record<MetricTone, string> = {
  primary: 'bg-primary/10 text-primary',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/15 text-warning-foreground',
  info: 'bg-info/10 text-info',
};

export function MetricCard({
  context,
  icon: Icon,
  label,
  tone = 'primary',
  value,
}: MetricCardProps) {
  return (
    <Card className="min-w-0 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-card-foreground">{value}</p>
        </div>
        <span
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-md',
            toneClassName[tone],
          )}
        >
          <Icon aria-hidden="true" className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">{context}</p>
    </Card>
  );
}
