import * as React from 'react';
import { cn } from '@/shared/lib/cn';

export interface RadioOption {
  value: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
}

export interface RadioProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
  description?: React.ReactNode;
  isError?: boolean;
}

export const Radio = React.forwardRef<HTMLInputElement, RadioProps>(
  ({ className, id, label, description, isError = false, disabled, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id || generatedId;

    return (
      <div className={cn('flex items-start gap-3 select-none', disabled && 'opacity-50 cursor-not-allowed')}>
        <div className="relative flex items-center justify-center min-h-6 pt-0.5">
          <input
            type="radio"
            id={inputId}
            ref={ref}
            disabled={disabled}
            aria-invalid={isError ? 'true' : undefined}
            className={cn(
              'peer appearance-none w-5 h-5 rounded-circle border bg-surface transition-all cursor-pointer',
              'border-border hover:border-primary',
              'checked:border-primary checked:border-5',
              'focus-visible:outline-2 focus-visible:outline-focus-ring focus-visible:outline-offset-2',
              'disabled:cursor-not-allowed disabled:pointer-events-none',
              isError && 'border-danger focus-visible:outline-danger',
              className
            )}
            {...props}
          />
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

Radio.displayName = 'Radio';

export interface RadioGroupProps {
  name: string;
  value?: string;
  defaultValue?: string;
  options: RadioOption[];
  onChange?: (value: string) => void;
  className?: string;
  isError?: boolean;
  disabled?: boolean;
}

export const RadioGroup: React.FC<RadioGroupProps> = ({
  name,
  value,
  defaultValue,
  options,
  onChange,
  className,
  isError,
  disabled,
}) => {
  const [internalValue, setInternalValue] = React.useState(defaultValue || '');
  const currentValue = value !== undefined ? value : internalValue;

  const handleChange = (val: string) => {
    if (value === undefined) {
      setInternalValue(val);
    }
    onChange?.(val);
  };

  return (
    <div role="radiogroup" className={cn('space-y-3', className)}>
      {options.map((opt) => (
        <Radio
          key={opt.value}
          name={name}
          value={opt.value}
          checked={currentValue === opt.value}
          disabled={disabled || opt.disabled}
          isError={isError}
          label={opt.label}
          description={opt.description}
          onChange={() => handleChange(opt.value)}
        />
      ))}
    </div>
  );
};

RadioGroup.displayName = 'RadioGroup';
