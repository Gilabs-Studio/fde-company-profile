import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';
import { useOptionalFormField } from './form-field';

export const selectVariants = cva(
  'flex w-full appearance-none rounded-md border bg-surface text-text pr-10 pl-3.5 transition-colors placeholder:text-text-subtle disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring focus-visible:outline-offset-1',
  {
    variants: {
      variant: {
        default: 'border-border focus:border-primary',
        error: 'border-danger text-danger focus-visible:outline-danger',
      },
      size: {
        sm: 'h-9 text-sm',
        md: 'min-h-[44px] py-2 text-base',
        lg: 'h-12 text-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'>,
    VariantProps<typeof selectVariants> {
  isError?: boolean;
  options?: SelectOption[];
  placeholder?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className,
      id,
      variant,
      size,
      isError = false,
      options,
      placeholder,
      children,
      ...props
    },
    ref
  ) => {
    const formField = useOptionalFormField();
    const selectId = id || formField?.id;
    const isFieldInvalid = isError || formField?.isError;
    const computedVariant = isFieldInvalid ? 'error' : variant;
    const describedBy =
      props['aria-describedby'] ||
      (formField
        ? formField.isError
          ? formField.errorId
          : formField.descriptionId
        : undefined);

    return (
      <div className="relative w-full">
        <select
          ref={ref}
          id={selectId}
          aria-invalid={isFieldInvalid ? 'true' : undefined}
          aria-describedby={describedBy}
          className={cn(selectVariants({ variant: computedVariant, size, className }))}
          {...props}
        >
          {placeholder && (
            <option value="" disabled hidden>
              {placeholder}
            </option>
          )}
          {options
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-text-muted">
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
    );
  }
);

Select.displayName = 'Select';
