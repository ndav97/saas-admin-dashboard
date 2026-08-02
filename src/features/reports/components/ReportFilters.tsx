import type { CustomerPlan } from '@/entities/customer/types';
import type {
  ReportFilters as ReportFiltersValue,
  ReportPeriod,
} from '@/entities/report/types';
import { SegmentedControl, Select } from '@/shared/ui';

type ReportFiltersProps = {
  filters: ReportFiltersValue;
  onPeriodChange: (period: ReportPeriod) => void;
  onPlanChange: (plan: CustomerPlan | undefined) => void;
};

const periodOptions = [
  { label: '3 meses', value: '3m' },
  { label: '6 meses', value: '6m' },
  { label: '12 meses', value: '12m' },
] satisfies { label: string; value: ReportPeriod }[];

export function ReportFilters({
  filters,
  onPeriodChange,
  onPlanChange,
}: ReportFiltersProps) {
  return (
    <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
      <SegmentedControl
        ariaLabel="Periodo del reporte"
        className="max-w-full self-start"
        onChange={onPeriodChange}
        options={periodOptions}
        value={filters.period}
      />
      <label className="min-w-0 sm:w-44" htmlFor="report-plan-filter">
        <span className="mb-1.5 block text-sm font-medium text-foreground">Plan</span>
        <Select
          aria-label="Plan del reporte"
          id="report-plan-filter"
          onChange={(event) =>
            onPlanChange((event.target.value || undefined) as CustomerPlan | undefined)
          }
          value={filters.plan ?? ''}
        >
          <option value="">Todos los planes</option>
          <option value="starter">Starter</option>
          <option value="growth">Growth</option>
          <option value="enterprise">Enterprise</option>
        </Select>
      </label>
    </div>
  );
}
