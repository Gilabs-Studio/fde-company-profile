import * as React from 'react';
import { cn } from '@/shared/lib/cn';

export interface SwitchProps {
  id?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  label?: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
  name?: string;
  value?: string;
}

export const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(
  (
    {
      id,
      checked,
      defaultChecked = false,
      onCheckedChange,
      disabled = false,
      label,
      description,
      className,
      name,
      value,
    },
    ref
  ) => {
    const generatedId = React.useId();
    const switchId = id || generatedId;

    const [internalChecked, setInternalChecked] = React.useState(defaultChecked);
    const isChecked = checked !== undefined ? checked : internalChecked;

    const handleClick = () => {
      if (disabled) return;
      const nextChecked = !isChecked;
      if (checked === undefined) {
        setInternalChecked(nextChecked);
      }
      onCheckedChange?.(nextChecked);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleClick();
      }
    };

    return (
      <div className={cn('flex items-start gap-3 select-none', disabled && 'opacity-50 cursor-not-allowed')}>
        <button
          type="button"
          role="switch"
          id={switchId}
          ref={ref}
          aria-checked={isChecked}
          disabled={disabled}
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          className={cn(
            'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-2 focus-visible:outline-focus-ring focus-visible:outline-offset-2',
            isChecked ? 'bg-primary' : 'bg-border-strong',
            disabled && 'cursor-not-allowed pointer-events-none',
            className
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none inline-block h-5 w-5 transform rounded-circle bg-surface shadow-md ring-0 transition duration-200 ease-in-out',
              isChecked ? 'translate-x-5' : 'translate-x-0'
            )}
          />
        </button>
        {(label || description) && (
          <label htmlFor={switchId} className="flex flex-col cursor-pointer">
            {label && <span className="text-sm font-medium text-text leading-tight">{label}</span>}
            {description && (
              <span className="text-xs text-text-muted mt-0.5">{description}</span>
            )}
          </label>
        )}
        {name && (
          <input
            type="hidden"
            name={name}
            value={isChecked ? value || 'on' : ''}
          />
        )}
      </div>
    );
  }
);

Switch.displayName = 'Switch';
