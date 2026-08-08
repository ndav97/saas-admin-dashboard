import type { HTMLAttributes } from 'react';

import { cn } from '@/shared/lib/cn';

export type SegmentedControlOption<T extends string> = {
  label: string;
  value: T;
};

type SegmentedControlProps<T extends string> = Pick<
  HTMLAttributes<HTMLDivElement>,
  'aria-describedby' | 'aria-errormessage' | 'aria-invalid' | 'id'
> & {
  ariaLabel: string;
  value: T;
  options: SegmentedControlOption<T>[];
  onChange: (value: T) => void;
  className?: string;
  disabled?: boolean;
};

export function SegmentedControl<T extends string>({
  'aria-describedby': ariaDescribedBy,
  'aria-errormessage': ariaErrorMessage,
  'aria-invalid': ariaInvalid,
  ariaLabel,
  className,
  disabled = false,
  id,
  onChange,
  options,
  value,
}: SegmentedControlProps<T>) {
  return (
    <div
      aria-describedby={ariaDescribedBy}
      aria-errormessage={ariaErrorMessage}
      aria-invalid={ariaInvalid}
      aria-label={ariaLabel}
      className={cn('inline-flex h-10 items-center rounded-md bg-muted p-1', className)}
      id={id}
      role="group"
    >
      {options.map((option) => (
        <button
          aria-pressed={option.value === value}
          className={cn(
            'h-8 rounded px-3 text-xs font-medium text-muted-foreground outline-none transition hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-50',
            option.value === value && 'bg-card text-foreground shadow-sm',
          )}
          disabled={disabled}
          key={option.value}
          onClick={() => onChange(option.value)}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
