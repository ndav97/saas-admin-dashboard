import type { ImgHTMLAttributes } from 'react';

import { cn } from '@/shared/lib/cn';

type AvatarProps = ImgHTMLAttributes<HTMLImageElement> & {
  fallback: string;
  size?: 'sm' | 'md' | 'lg';
};

const sizeClassName = {
  sm: 'h-8 w-8 text-[11px]',
  md: 'h-10 w-10 text-xs',
  lg: 'h-12 w-12 text-sm',
};

export function Avatar({ alt, className, fallback, size = 'md', src, ...props }: AvatarProps) {
  const sharedClassName = cn(
    'shrink-0 rounded-full object-cover ring-1 ring-border',
    sizeClassName[size],
    className,
  );

  if (src) {
    return <img alt={alt} className={sharedClassName} src={src} {...props} />;
  }

  return (
    <span
      aria-label={alt}
      className={cn(
        sharedClassName,
        'inline-flex items-center justify-center bg-muted font-semibold text-muted-foreground',
      )}
      role="img"
    >
      {fallback.slice(0, 2).toUpperCase()}
    </span>
  );
}
