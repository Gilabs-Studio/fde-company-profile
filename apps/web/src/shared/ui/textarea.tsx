import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';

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
  ({ className, variant, isError = false, rows = 3, ...props }, ref) => {
    const computedVariant = isError ? 'error' : variant;

    return (
      <textarea
        ref={ref}
        rows={rows}
        aria-invalid={isError ? 'true' : undefined}
        className={cn(textareaVariants({ variant: computedVariant, className }))}
        {...props}
      />
    );
  }
);

Textarea.displayName = 'Textarea';
