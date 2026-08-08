import { cloneElement, isValidElement } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';

import { cn } from '@/shared/lib/cn';

type FieldProps = HTMLAttributes<HTMLDivElement> & {
  label: string;
  htmlFor: string;
  description?: string;
  error?: string;
  children: ReactNode;
};

type FieldControlProps = {
  'aria-describedby'?: string;
  'aria-errormessage'?: string;
};

function mergeIdReferences(...references: (string | undefined)[]) {
  return references.filter(Boolean).join(' ') || undefined;
}

export function Field({
  children,
  className,
  description,
  error,
  htmlFor,
  label,
  ...props
}: FieldProps) {
  const descriptionId = description ? `${htmlFor}-description` : undefined;
  const errorId = error ? `${htmlFor}-error` : undefined;
  const control = isValidElement<FieldControlProps>(children)
    ? cloneElement(children, {
        'aria-describedby': mergeIdReferences(
          children.props['aria-describedby'],
          descriptionId,
        ),
        'aria-errormessage': errorId ?? children.props['aria-errormessage'],
      })
    : children;

  return (
    <div className={cn('space-y-1.5', className)} {...props}>
      <label className="block text-sm font-medium text-foreground" htmlFor={htmlFor}>
        {label}
      </label>
      {control}
      {description ? (
        <p className="text-xs text-muted-foreground" id={descriptionId}>
          {description}
        </p>
      ) : null}
      {error ? (
        <p
          aria-atomic="true"
          aria-live="polite"
          className="text-xs text-destructive"
          id={errorId}
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
