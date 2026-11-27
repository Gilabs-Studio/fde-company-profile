import * as React from "react";
import { Link } from "@/i18n/routing";
import { FieldGroup, Field, FieldLabel, FieldDescription, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { registerSchema } from "../schemas/auth.schema";
import { AuthShell } from "./AuthShell";

type PlanCode = "starter" | "growth" | "scale";

const PLAN_LABELS: Record<PlanCode, string> = {
  starter: "Starter",
  growth: "Growth",
  scale: "Scale",
};

export interface SignUpFormProps {
  selectedPlan?: PlanCode;
  onSubmit: (values: { email: string; whatsapp: string; password: string }) => Promise<unknown> | void;
  isLoading: boolean;
  error?: string | null;
}

export function SignUpForm({
  selectedPlan,
  onSubmit,
  isLoading,
  error,
}: SignUpFormProps) {
  const [email, setEmail] = React.useState("");
  const [whatsapp, setWhatsapp] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string | undefined>>({});

  const emailRef = React.useRef<HTMLInputElement>(null);
  const whatsappRef = React.useRef<HTMLInputElement>(null);
  const passwordRef = React.useRef<HTMLInputElement>(null);

  const validateSingleField = (field: "email" | "whatsapp" | "password", value: string) => {
    if (!value) return;
    const single = registerSchema.shape[field].safeParse(value);
    setFieldErrors((prev) => ({
      ...prev,
      [field]: single.success ? undefined : single.error.issues[0]?.message,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = registerSchema.safeParse({ email, whatsapp, password });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.whatsapp) whatsappRef.current?.focus();
      else if (nextErrors.password) passwordRef.current?.focus();
      return;
    }

    setFieldErrors({});
    try {
      await onSubmit(parsed.data);
    } catch {
      // Handled via error prop
    }
  };

  const loginHref = selectedPlan
    ? `/login?return_url=${encodeURIComponent(`/checkout?plan=${selectedPlan}`)}`
    : "/login";

  return (
    <AuthShell
      title="Daftar Akun"
      subtitle={
        selectedPlan
          ? `Buat akun untuk melanjutkan paket ${PLAN_LABELS[selectedPlan]}.`
          : "Buat akun baru dengan email, nomor WhatsApp, dan kata sandi."
      }
    >
      {selectedPlan && (
        <nav aria-label="Tahapan pendaftaran" className="pb-1">
          <ol className="grid grid-cols-2 gap-2 text-xs">
            <li
              aria-current="step"
              className="px-3 py-2 rounded-xl bg-secondary border border-border-strong font-semibold text-foreground text-center"
            >
              1. Daftar akun
            </li>
            <li className="px-3 py-2 rounded-xl bg-background border border-border text-muted-foreground text-center">
              2. Bayar {PLAN_LABELS[selectedPlan]}
            </li>
          </ol>
        </nav>
      )}

      {error && (
        <div
          role="alert"
          aria-live="polite"
          className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs font-medium"
        >
          {error}
        </div>
      )}

      <form method="post" onSubmit={handleSubmit} noValidate className="space-y-4">
        <FieldGroup className="space-y-3.5">
          <Field>
            <FieldLabel htmlFor="signup-email" required>
              Email
            </FieldLabel>
            <Input
              ref={emailRef}
              id="signup-email"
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
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              onBlur={() => validateSingleField("email", email)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "signup-email-error" : undefined}
              required
            />
            {fieldErrors.email && (
              <FieldError id="signup-email-error">{fieldErrors.email}</FieldError>
            )}
          </Field>

          <Field>
            <FieldLabel htmlFor="signup-whatsapp" required>
              Nomor WhatsApp
            </FieldLabel>
            <Input
              ref={whatsappRef}
              id="signup-whatsapp"
              name="whatsapp"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="next"
              placeholder="081234567890"
              value={whatsapp}
              onChange={(e) => {
                setWhatsapp(e.target.value);
                if (fieldErrors.whatsapp) setFieldErrors((p) => ({ ...p, whatsapp: undefined }));
              }}
              onBlur={() => validateSingleField("whatsapp", whatsapp)}
              aria-invalid={Boolean(fieldErrors.whatsapp)}
              aria-describedby={
                fieldErrors.whatsapp ? "signup-whatsapp-hint signup-whatsapp-error" : "signup-whatsapp-hint"
              }
              required
            />
            <FieldDescription id="signup-whatsapp-hint">
              Nomor aktif untuk dihubungi tim GiLabs terkait project Anda.
            </FieldDescription>
            {fieldErrors.whatsapp && (
              <FieldError id="signup-whatsapp-error">{fieldErrors.whatsapp}</FieldError>
            )}
          </Field>

          <Field>
            <FieldLabel htmlFor="signup-password" required>
              Kata Sandi
            </FieldLabel>
            <Input
              ref={passwordRef}
              id="signup-password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={10}
              enterKeyHint="done"
              placeholder="Minimal 10 karakter"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
              }}
              onBlur={() => validateSingleField("password", password)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "signup-password-error signup-password-hint" : "signup-password-hint"
              }
              required
            />
            <FieldDescription id="signup-password-hint">Minimal 10 karakter.</FieldDescription>
            {fieldErrors.password && (
              <FieldError id="signup-password-error">{fieldErrors.password}</FieldError>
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
          Daftar
        </Button>

        <p className="text-center text-xs text-muted-foreground leading-relaxed">
          Dengan mendaftar, Anda menyetujui{" "}
          <Link
            href="/terms"
            className="text-foreground underline underline-offset-4 hover:opacity-80 cursor-pointer"
          >
            Syarat &amp; Ketentuan
          </Link>{" "}
          dan{" "}
          <Link
            href="/privacy"
            className="text-foreground underline underline-offset-4 hover:opacity-80 cursor-pointer"
          >
            Kebijakan Privasi
          </Link>{" "}
          GiLabs.
        </p>

        <p className="text-center text-xs text-muted-foreground pt-1">
          Sudah punya akun?{" "}
          <Link href={loginHref} className="text-foreground hover:underline font-medium cursor-pointer">
            Masuk
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
