import * as React from "react";
import { Link } from "@/i18n/routing";
import { FieldGroup, Field, FieldLabel, FieldDescription, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { loginSchema } from "../schemas/auth.schema";
import { AuthShell } from "./AuthShell";

export interface LoginFormProps {
  onSubmit: (values: { email: string; password: string; whatsapp?: string }) => Promise<unknown> | void;
  isLoading: boolean;
  error?: string | null;
}

export function LoginForm({ onSubmit, isLoading, error }: LoginFormProps) {
  const [email, setEmail] = React.useState("");
  const [whatsapp, setWhatsapp] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<{
    email?: string;
    whatsapp?: string;
    password?: string;
  }>({});

  const emailRef = React.useRef<HTMLInputElement>(null);
  const whatsappRef = React.useRef<HTMLInputElement>(null);
  const passwordRef = React.useRef<HTMLInputElement>(null);

  const validateField = (field: "email" | "whatsapp" | "password", val: string) => {
    const parsed = loginSchema.shape[field].safeParse(val);
    setFieldErrors((prev) => ({
      ...prev,
      [field]: parsed.success ? undefined : parsed.error.issues[0]?.message,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = loginSchema.safeParse({
      email,
      whatsapp: whatsapp.trim() || undefined,
      password,
    });
    if (!parsed.success) {
      const nextErrors: { email?: string; whatsapp?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as "email" | "whatsapp" | "password";
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      if (nextErrors.email) {
        emailRef.current?.focus();
      } else if (nextErrors.whatsapp) {
        whatsappRef.current?.focus();
      } else if (nextErrors.password) {
        passwordRef.current?.focus();
      }
      return;
    }
    setFieldErrors({});
    try {
      await onSubmit({
        email: parsed.data.email,
        password: parsed.data.password,
        ...(parsed.data.whatsapp ? { whatsapp: parsed.data.whatsapp } : {}),
      });
    } catch {
      // Error surfaced through error prop
    }
  };

  return (
    <AuthShell title="Masuk" subtitle="Masuk ke portal langganan GiLabs Anda.">
      {error && (
        <div
          role="alert"
          aria-live="polite"
          className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs font-medium"
        >
          {error}
        </div>
      )}

      <form method="post" onSubmit={handleSubmit} noValidate className="space-y-5">
        <FieldGroup className="space-y-4">
          <Field>
            <FieldLabel htmlFor="email" required>
              Email
            </FieldLabel>
            <Input
              ref={emailRef}
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              placeholder="nama@perusahaan.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              onBlur={() => {
                if (email.length > 0) validateField("email", email);
              }}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
              required
            />
            {fieldErrors.email && (
              <FieldError id="login-email-error">{fieldErrors.email}</FieldError>
            )}
          </Field>

          <Field>
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor="password" required>
                Kata Sandi
              </FieldLabel>
              <Link
                href="/forgot-password"
                className="text-xs text-muted-foreground hover:text-foreground transition-colors py-1 cursor-pointer"
              >
                Lupa sandi?
              </Link>
            </div>
            <Input
              ref={passwordRef}
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              enterKeyHint="done"
              placeholder="Masukkan kata sandi"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }
              }}
              onBlur={() => {
                if (password.length > 0) validateField("password", password);
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
              required
            />
            {fieldErrors.password && (
              <FieldError id="login-password-error">{fieldErrors.password}</FieldError>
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
          Masuk
        </Button>

        <p className="text-center text-xs text-muted-foreground pt-1">
          Belum punya akun?{" "}
          <Link href="/signup" className="text-foreground hover:underline font-medium cursor-pointer">
            Daftar
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
