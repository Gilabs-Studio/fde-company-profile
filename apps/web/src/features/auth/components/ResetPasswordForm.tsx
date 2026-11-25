import * as React from "react";
import { Link } from "@/i18n/routing";
import { FieldGroup, Field, FieldLabel, FieldDescription, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { resetPasswordSchema } from "../schemas/auth.schema";
import { AuthShell } from "./AuthShell";

export interface ResetPasswordFormProps {
  token: string;
  onSubmit: (values: { token: string; new_password: string }) => Promise<unknown> | void;
  isLoading: boolean;
  error?: string | null;
  successMessage?: string | null;
}

export function ResetPasswordForm({
  token,
  onSubmit,
  isLoading,
  error,
  successMessage,
}: ResetPasswordFormProps) {
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<{
    new_password?: string;
    confirm_password?: string;
  }>({});

  const newPassRef = React.useRef<HTMLInputElement>(null);
  const confirmPassRef = React.useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = resetPasswordSchema.safeParse({
      new_password: newPassword,
      confirm_password: confirmPassword,
    });
    if (!parsed.success) {
      const nextErrors: { new_password?: string; confirm_password?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as "new_password" | "confirm_password";
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      if (nextErrors.new_password) {
        newPassRef.current?.focus();
      } else if (nextErrors.confirm_password) {
        confirmPassRef.current?.focus();
      }
      return;
    }
    setFieldErrors({});
    try {
      await onSubmit({ token, new_password: parsed.data.new_password });
    } catch {
      // Handled via error prop
    }
  };

  if (!token) {
    return (
      <AuthShell
        title="Tautan Tidak Valid"
        subtitle="Token pengaturan ulang kata sandi tidak ditemukan pada tautan ini."
      >
        <Link
          href="/forgot-password"
          className="inline-flex w-full min-h-[44px] items-center justify-center rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
        >
          Minta Tautan Baru
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Atur Ulang Kata Sandi"
      subtitle="Buat kata sandi baru untuk mengamankan akses portal Anda."
    >
      {error && (
        <div
          role="alert"
          aria-live="polite"
          className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs font-medium"
        >
          {error}
        </div>
      )}

      {successMessage ? (
        <div className="space-y-4">
          <div
            role="status"
            aria-live="polite"
            className="p-4 rounded-xl bg-success/10 border border-success/30 text-foreground text-xs leading-relaxed"
          >
            {successMessage}
          </div>
          <Link
            href="/login"
            className="inline-flex w-full min-h-[44px] items-center justify-center rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
          >
            Masuk dengan Kata Sandi Baru
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <FieldGroup className="space-y-4">
            <Field>
              <FieldLabel htmlFor="reset-new-password" required>
                Kata Sandi Baru
              </FieldLabel>
              <Input
                ref={newPassRef}
                id="reset-new-password"
                name="new_password"
                type="password"
                autoComplete="new-password"
                placeholder="Minimal 10 karakter"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (fieldErrors.new_password) {
                    setFieldErrors((prev) => ({ ...prev, new_password: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.new_password)}
                aria-describedby="reset-password-hint"
                required
              />
              <FieldDescription id="reset-password-hint">
                Minimal 10 karakter. Semua sesi lama akan otomatis keluar.
              </FieldDescription>
              {fieldErrors.new_password && <FieldError>{fieldErrors.new_password}</FieldError>}
            </Field>

            <Field>
              <FieldLabel htmlFor="reset-confirm-password" required>
                Konfirmasi Kata Sandi
              </FieldLabel>
              <Input
                ref={confirmPassRef}
                id="reset-confirm-password"
                name="confirm_password"
                type="password"
                autoComplete="new-password"
                placeholder="Ulangi kata sandi baru"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirm_password) {
                    setFieldErrors((prev) => ({ ...prev, confirm_password: undefined }));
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

          <Button
            type="submit"
            variant="default"
            size="lg"
            isLoading={isLoading}
            className="w-full min-h-[44px] rounded-xl font-semibold"
          >
            Simpan Kata Sandi Baru
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
