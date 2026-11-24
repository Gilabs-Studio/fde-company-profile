import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';
import { useOptionalFormField } from './form-field';

export const inputVariants = cva(
  'flex w-full rounded-md border bg-surface text-text transition-colors placeholder:text-text-subtle disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-focus-ring focus-visible:outline-offset-1',
  {
    variants: {
      variant: {
        default: 'border-border focus:border-primary',
        error: 'border-danger text-danger focus-visible:outline-danger',
      },
      size: {
        sm: 'h-9 px-3 text-sm',
        md: 'min-h-[44px] px-3.5 py-2 text-base',
        lg: 'h-12 px-4 text-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputVariants> {
  isError?: boolean;
  prefixIcon?: React.ReactNode;
  suffixIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      id,
      type = 'text',
      variant,
      size,
      isError = false,
      prefixIcon,
      suffixIcon,
      onFocus,
      onKeyDown,
      ...props
    },
    ref
  ) => {
    const formField = useOptionalFormField();
    const inputId = id || formField?.id;
    const isFieldInvalid = isError || formField?.isError;
    const computedVariant = isFieldInvalid ? 'error' : variant;
    const describedBy =
      props['aria-describedby'] ||
      (formField
        ? formField.isError
          ? formField.errorId
          : formField.descriptionId
        : undefined);

    // Otomatisasi Input: auto-select on focus (kecuali date/time/color/file)
    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      const nonSelectTypes = ['date', 'time', 'color', 'file', 'checkbox', 'radio'];
      if (!nonSelectTypes.includes(type)) {
        e.target.select();
      }
      onFocus?.(e);
    };

    // Otomatisasi Input: cegah non-angka untuk type="number"
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (type === 'number') {
        const allowedKeys = [
          'Backspace',
          'Delete',
          'Tab',
          'Escape',
          'Enter',
          'ArrowLeft',
          'ArrowRight',
          'ArrowUp',
          'ArrowDown',
          '.',
          '-',
        ];
        if (!allowedKeys.includes(e.key) && !/^\d$/.test(e.key) && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
        }
      }
      onKeyDown?.(e);
    };

    if (prefixIcon || suffixIcon) {
      return (
        <div className="relative flex items-center w-full">
          {prefixIcon && (
            <div className="absolute left-3 flex items-center pointer-events-none text-text-muted">
              {prefixIcon}
            </div>
          )}
          <input
            id={inputId}
            type={type}
            ref={ref}
            aria-invalid={isFieldInvalid ? 'true' : undefined}
            aria-describedby={describedBy}
            onFocus={handleFocus}
            onKeyDown={handleKeyDown}
            className={cn(
              inputVariants({ variant: computedVariant, size, className }),
              prefixIcon && 'pl-10',
              suffixIcon && 'pr-10'
            )}
            {...props}
          />
          {suffixIcon && (
            <div className="absolute right-3 flex items-center pointer-events-none text-text-muted">
              {suffixIcon}
            </div>
          )}
        </div>
      );
    }

    return (
      <input
        id={inputId}
        type={type}
        ref={ref}
        aria-invalid={isFieldInvalid ? 'true' : undefined}
        aria-describedby={describedBy}
        onFocus={handleFocus}
        onKeyDown={handleKeyDown}
        className={cn(inputVariants({ variant: computedVariant, size, className }))}
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';
