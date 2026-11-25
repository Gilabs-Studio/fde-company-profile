import * as React from 'react';
import { cn } from '@/shared/lib/cn';

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
  description?: React.ReactNode;
  isError?: boolean;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, id, label, description, isError = false, disabled, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id || generatedId;

    return (
      <div className={cn('flex items-start gap-3 select-none', disabled && 'opacity-50 cursor-not-allowed')}>
        <div className="relative flex items-center justify-center min-h-6 pt-0.5">
          <input
            type="checkbox"
            id={inputId}
            ref={ref}
            disabled={disabled}
            aria-invalid={isError ? 'true' : undefined}
            className={cn(
              'peer appearance-none w-5 h-5 rounded border bg-surface transition-all cursor-pointer',
              'border-border hover:border-primary',
              'checked:bg-primary checked:border-primary',
              'focus-visible:outline-2 focus-visible:outline-focus-ring focus-visible:outline-offset-2',
              'disabled:cursor-not-allowed disabled:pointer-events-none',
              isError && 'border-danger focus-visible:outline-danger',
              className
            )}
            {...props}
          />
          <svg
            className="pointer-events-none absolute w-3.5 h-3.5 text-primary-foreground opacity-0 peer-checked:opacity-100 transition-opacity"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        {(label || description) && (
          <label htmlFor={inputId} className="flex flex-col cursor-pointer">
            {label && <span className="text-sm font-medium text-text leading-tight">{label}</span>}
            {description && (
              <span className="text-xs text-text-muted mt-0.5">{description}</span>
            )}
          </label>
        )}
      </div>
    );
  }
);

Checkbox.displayName = 'Checkbox';
