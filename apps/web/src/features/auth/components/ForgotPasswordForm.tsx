import * as React from "react";
import { Link } from "@/i18n/routing";
import { FieldGroup, Field, FieldLabel, FieldDescription, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { forgotPasswordSchema } from "../schemas/auth.schema";
import { AuthShell } from "./AuthShell";

export interface ForgotPasswordFormProps {
  onSubmit: (values: { email: string }) => Promise<unknown> | void;
  isLoading: boolean;
  error?: string | null;
  successMessage?: string | null;
}

export function ForgotPasswordForm({
  onSubmit,
  isLoading,
  error,
  successMessage,
}: ForgotPasswordFormProps) {
  const [email, setEmail] = React.useState("");
  const [emailError, setEmailError] = React.useState<string | undefined>();
  const emailRef = React.useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setEmailError(parsed.error.issues[0]?.message);
      emailRef.current?.focus();
      return;
    }
    setEmailError(undefined);
    try {
      await onSubmit(parsed.data);
    } catch {
      // Handled via error prop
    }
  };

  return (
    <AuthShell
      title="Lupa Kata Sandi"
      subtitle="Masukkan alamat email akun Anda untuk menerima tautan pengaturan ulang kata sandi."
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
            {successMessage} Periksa folder kotak masuk atau spam email Anda. Tautan berlaku selama 1 jam.
          </div>
          <Link
            href="/login"
            className="inline-flex w-full min-h-[44px] items-center justify-center rounded-xl bg-secondary text-foreground text-xs font-semibold hover:bg-accent transition-colors cursor-pointer"
          >
            Kembali ke halaman Masuk
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <FieldGroup className="space-y-4">
            <Field>
              <FieldLabel htmlFor="forgot-email" required>
                Email Terdaftar
              </FieldLabel>
              <Input
                ref={emailRef}
                id="forgot-email"
                name="email"
                type="email"
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="nama@perusahaan.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError(undefined);
                }}
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? "forgot-email-error" : "forgot-email-desc"}
                required
              />
              <FieldDescription id="forgot-email-desc">
                Kami akan mengirimkan tautan reset ke email ini jika akun ditemukan.
              </FieldDescription>
              {emailError && <FieldError id="forgot-email-error">{emailError}</FieldError>}
            </Field>
          </FieldGroup>

          <Button
            type="submit"
            variant="default"
            size="lg"
            isLoading={isLoading}
            className="w-full min-h-[44px] rounded-xl font-semibold"
          >
            Kirim Tautan Reset
          </Button>

          <div className="text-center">
            <Link
              href="/login"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors py-1 cursor-pointer"
            >
              Kembali ke Masuk
            </Link>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
