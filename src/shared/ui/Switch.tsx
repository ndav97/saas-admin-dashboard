import { useId } from 'react';

import { cn } from '@/shared/lib/cn';

type SwitchProps = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  error?: string;
  id?: string;
};

export function Switch({
  checked,
  description,
  disabled = false,
  error,
  id,
  label,
  onCheckedChange,
}: SwitchProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const labelId = `${controlId}-label`;
  const descriptionId = `${controlId}-description`;
  const errorId = `${controlId}-error`;

  return (
    <div>
      <button
        aria-checked={checked}
        aria-describedby={description ? descriptionId : undefined}
        aria-errormessage={error ? errorId : undefined}
        aria-invalid={error ? true : undefined}
        aria-labelledby={labelId}
        className="flex w-full items-center justify-between gap-4 rounded-md text-left outline-none transition focus-visible:ring-2 focus-visible:ring-primary/35 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50"
        disabled={disabled}
        id={controlId}
        onClick={() => onCheckedChange(!checked)}
        role="switch"
        type="button"
      >
        <span className="min-w-0">
          <span className="block text-sm font-medium text-foreground" id={labelId}>
            {label}
          </span>
          {description ? (
            <span
              className="mt-1 block text-xs leading-5 text-muted-foreground"
              id={descriptionId}
            >
              {description}
            </span>
          ) : null}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            'relative h-6 w-11 shrink-0 rounded-full border border-transparent bg-muted transition-colors',
            checked && 'bg-primary',
          )}
        >
          <span
            className={cn(
              'absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-card shadow-sm transition-transform',
              checked && 'translate-x-5',
            )}
          />
        </span>
      </button>
      {error ? (
        <p
          aria-atomic="true"
          aria-live="polite"
          className="mt-1.5 text-xs text-destructive"
          id={errorId}
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
