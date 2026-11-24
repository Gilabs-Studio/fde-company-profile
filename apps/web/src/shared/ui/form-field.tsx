import * as React from 'react';
import { cn } from '@/shared/lib/cn';

export interface FormFieldContextValue {
  id: string;
  errorId: string;
  descriptionId: string;
  isError: boolean;
  isRequired: boolean;
}

const FormFieldContext = React.createContext<FormFieldContextValue | null>(null);

export function useFormField() {
  const context = React.useContext(FormFieldContext);
  if (!context) {
    throw new Error('useFormField harus digunakan di dalam <FormField>');
  }
  return context;
}

export function useOptionalFormField() {
  return React.useContext(FormFieldContext);
}

export interface FormFieldProps extends React.HTMLAttributes<HTMLDivElement> {
  id?: string;
  isError?: boolean;
  isRequired?: boolean;
}

export const FormField: React.FC<FormFieldProps> = ({
  id,
  isError = false,
  isRequired = false,
  className,
  children,
  ...props
}) => {
  const generatedId = React.useId();
  const fieldId = id || generatedId;
  const errorId = `${fieldId}-error`;
  const descriptionId = `${fieldId}-desc`;

  return (
    <FormFieldContext.Provider
      value={{
        id: fieldId,
        errorId,
        descriptionId,
        isError,
        isRequired,
      }}
    >
      <div className={cn('space-y-1.5 w-full', className)} {...props}>
        {children}
      </div>
    </FormFieldContext.Provider>
  );
};

FormField.displayName = 'FormField';

export interface FieldLabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {}

export const FieldLabel: React.FC<FieldLabelProps> = ({ className, children, ...props }) => {
  const { id, isRequired } = useFormField();

  return (
    <label
      htmlFor={id}
      className={cn(
        'block text-sm font-medium text-text select-none cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
      {isRequired && <span className="text-danger ml-1" aria-hidden="true">*</span>}
    </label>
  );
};

FieldLabel.displayName = 'FieldLabel';

export interface FieldDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {}

export const FieldDescription: React.FC<FieldDescriptionProps> = ({
  className,
  children,
  ...props
}) => {
  const { descriptionId } = useFormField();

  if (!children) return null;

  return (
    <p
      id={descriptionId}
      className={cn('text-xs text-text-muted mt-1', className)}
      {...props}
    >
      {children}
    </p>
  );
};

FieldDescription.displayName = 'FieldDescription';

export interface FieldErrorProps extends React.HTMLAttributes<HTMLParagraphElement> {}

export const FieldError: React.FC<FieldErrorProps> = ({ className, children, ...props }) => {
  const { errorId, isError } = useFormField();

  if (!isError || !children) return null;

  return (
    <p
      id={errorId}
      role="alert"
      className={cn('text-xs font-medium text-danger mt-1 flex items-center gap-1', className)}
      {...props}
    >
      <svg
        className="w-3.5 h-3.5 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <span>{children}</span>
    </p>
  );
};

FieldError.displayName = 'FieldError';
