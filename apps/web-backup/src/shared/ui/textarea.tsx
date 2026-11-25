import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';
import { useOptionalFormField } from './form-field';

export const textareaVariants = cva(
  'flex w-full rounded-md border bg-surface text-text p-3 text-base transition-colors placeholder:text-text-subtle disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-focus-ring focus-visible:outline-offset-1 resize-y',
  {
    variants: {
      variant: {
        default: 'border-border focus:border-primary',
        error: 'border-danger text-danger focus-visible:outline-danger',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    VariantProps<typeof textareaVariants> {
  isError?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, id, variant, isError = false, rows = 3, ...props }, ref) => {
    const formField = useOptionalFormField();
    const textareaId = id || formField?.id;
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
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        aria-invalid={isFieldInvalid ? 'true' : undefined}
        aria-describedby={describedBy}
        className={cn(textareaVariants({ variant: computedVariant, className }))}
        {...props}
      />
    );
  }
);

Textarea.displayName = 'Textarea';
