import type { HTMLAttributes, ReactNode } from 'react';

import { cn } from '@/shared/lib/cn';

type FieldProps = HTMLAttributes<HTMLDivElement> & {
  label: string;
  htmlFor: string;
  description?: string;
  error?: string;
  children: ReactNode;
};

export function Field({
  children,
  className,
  description,
  error,
  htmlFor,
  label,
  ...props
}: FieldProps) {
  const message = error ?? description;

  return (
    <div className={cn('space-y-1.5', className)} {...props}>
      <label className="block text-sm font-medium text-foreground" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {message ? (
        <p className={cn('text-xs text-muted-foreground', error && 'text-destructive')}>
          {message}
        </p>
      ) : null}
    </div>
  );
}
