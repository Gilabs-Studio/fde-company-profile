import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';

export const avatarVariants = cva(
  'relative inline-flex items-center justify-center rounded-circle bg-primary/10 text-primary font-semibold select-none overflow-hidden shrink-0 border border-border-subtle',
  {
    variants: {
      size: {
        sm: 'w-8 h-8 text-xs',
        md: 'w-10 h-10 text-sm',
        lg: 'w-12 h-12 text-base',
        xl: 'w-16 h-16 text-lg',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  }
);

export interface AvatarProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof avatarVariants> {
  src?: string;
  alt?: string;
  name?: string;
  status?: 'online' | 'offline' | 'busy' | 'away';
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  alt,
  name,
  size = 'md',
  status,
  className,
  ...props
}) => {
  const [hasError, setHasError] = React.useState(false);

  // Extract initials from name (e.g. "Kevin Sanjaya" -> "KS")
  const getInitials = (text?: string) => {
    if (!text) return '?';
    const parts = text.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const statusColorMap = {
    online: 'bg-success',
    offline: 'bg-text-muted',
    busy: 'bg-danger',
    away: 'bg-warning',
  };

  const statusSizeMap = {
    sm: 'w-2 h-2',
    md: 'w-2.5 h-2.5',
    lg: 'w-3 h-3',
    xl: 'w-3.5 h-3.5',
  };

  return (
    <div className="relative inline-block shrink-0">
      <div
        className={cn(avatarVariants({ size, className }))}
        role="img"
        aria-label={alt || name || 'Avatar pengguna'}
        {...props}
      >
        {src && !hasError ? (
          <img
            src={src}
            alt={alt || name || ''}
            onError={() => setHasError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{getInitials(name)}</span>
        )}
      </div>

      {status && (
        <span
          className={cn(
            'absolute bottom-0 right-0 rounded-circle ring-2 ring-surface',
            statusColorMap[status],
            statusSizeMap[size || 'md']
          )}
          aria-hidden="true"
        />
      )}
    </div>
  );
};

Avatar.displayName = 'Avatar';
