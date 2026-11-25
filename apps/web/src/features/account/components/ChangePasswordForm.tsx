import * as React from "react";
import { FieldGroup, Field, FieldLabel, FieldDescription, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { changePasswordSchema } from "../schemas/account.schema";

export interface ChangePasswordFormProps {
  onSubmit: (values: { current_password: string; new_password: string }) => void;
  isLoading: boolean;
  isSuccess?: boolean;
  successMessage?: string | null;
  errorMessage?: string | null;
}

export function ChangePasswordForm({
  onSubmit,
  isLoading,
  isSuccess,
  successMessage,
  errorMessage,
}: ChangePasswordFormProps) {
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<{
    current_password?: string;
    new_password?: string;
    confirm_password?: string;
  }>({});

  const currentRef = React.useRef<HTMLInputElement>(null);
  const newRef = React.useRef<HTMLInputElement>(null);
  const confirmRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (isSuccess) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  }, [isSuccess]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = changePasswordSchema.safeParse({
      current_password: currentPassword,
      new_password: newPassword,
      confirm_password: confirmPassword,
    });
    if (!parsed.success) {
      const nextErrors: {
        current_password?: string;
        new_password?: string;
        confirm_password?: string;
      } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as "current_password" | "new_password" | "confirm_password";
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      if (nextErrors.current_password) currentRef.current?.focus();
      else if (nextErrors.new_password) newRef.current?.focus();
      else if (nextErrors.confirm_password) confirmRef.current?.focus();
      return;
    }
    setFieldErrors({});
    onSubmit({
      current_password: parsed.data.current_password,
      new_password: parsed.data.new_password,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5">
      {errorMessage && (
        <div role="alert" className="p-3 rounded-xl bg-destructive/10 text-destructive text-xs">
          {errorMessage}
        </div>
      )}

      <FieldGroup className="space-y-4">
        <Field>
          <FieldLabel htmlFor="current-password" required>
            Kata Sandi Saat Ini
          </FieldLabel>
          <Input
            ref={currentRef}
            id="current-password"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              if (fieldErrors.current_password) {
                setFieldErrors((p) => ({ ...p, current_password: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.current_password)}
            required
          />
          {fieldErrors.current_password && (
            <FieldError>{fieldErrors.current_password}</FieldError>
          )}
        </Field>

        <Field>
          <FieldLabel htmlFor="new-password" required>
            Kata Sandi Baru
          </FieldLabel>
          <Input
            ref={newRef}
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              if (fieldErrors.new_password) {
                setFieldErrors((p) => ({ ...p, new_password: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.new_password)}
            required
          />
          <FieldDescription>Minimal 10 karakter.</FieldDescription>
          {fieldErrors.new_password && <FieldError>{fieldErrors.new_password}</FieldError>}
        </Field>

        <Field>
          <FieldLabel htmlFor="confirm-new-password" required>
            Konfirmasi Kata Sandi Baru
          </FieldLabel>
          <Input
            ref={confirmRef}
            id="confirm-new-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (fieldErrors.confirm_password) {
                setFieldErrors((p) => ({ ...p, confirm_password: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.confirm_password)}
            required
          />
          {fieldErrors.confirm_password && (
            <FieldError>{fieldErrors.confirm_password}</FieldError>
          )}
        </Field>
      </FieldGroup>

      <div className="flex items-center gap-3 pt-1">
        <Button type="submit" variant="default" size="sm" isLoading={isLoading} className="min-h-[44px] sm:min-h-0 px-5">
          Perbarui Kata Sandi
        </Button>
        {successMessage && <span className="text-xs text-success">{successMessage}</span>}
      </div>
    </form>
  );
}
