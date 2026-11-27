import * as React from "react";
import { Link } from "@/i18n/routing";
import { FieldGroup, Field, FieldLabel, FieldDescription, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { acceptInviteSchema } from "../schemas/auth.schema";
import type { InvitePreview } from "../types/auth.types";
import { AuthShell } from "./AuthShell";

export interface AcceptInviteFormProps {
  token: string;
  preview?: InvitePreview;
  isPreviewLoading: boolean;
  isPreviewError: boolean;
  onSubmit: (values: { token: string; name: string; whatsapp: string; password: string }) => Promise<unknown> | void;
  isSubmitting: boolean;
  error?: string | null;
}

export function AcceptInviteForm({
  token,
  preview,
  isPreviewLoading,
  isPreviewError,
  onSubmit,
  isSubmitting,
  error,
}: AcceptInviteFormProps) {
  const [name, setName] = React.useState("");
  const [whatsapp, setWhatsapp] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<{
    name?: string;
    whatsapp?: string;
    password?: string;
    confirm_password?: string;
  }>({});

  const nameRef = React.useRef<HTMLInputElement>(null);
  const whatsappRef = React.useRef<HTMLInputElement>(null);
  const passwordRef = React.useRef<HTMLInputElement>(null);
  const confirmRef = React.useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = acceptInviteSchema.safeParse({
      name,
      whatsapp,
      password,
      confirm_password: confirmPassword,
    });
    if (!parsed.success) {
      const nextErrors: {
        name?: string;
        whatsapp?: string;
        password?: string;
        confirm_password?: string;
      } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as "name" | "whatsapp" | "password" | "confirm_password";
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      if (nextErrors.name) nameRef.current?.focus();
      else if (nextErrors.whatsapp) whatsappRef.current?.focus();
      else if (nextErrors.password) passwordRef.current?.focus();
      else if (nextErrors.confirm_password) confirmRef.current?.focus();
      return;
    }
    setFieldErrors({});
    try {
      await onSubmit({
        token,
        name: parsed.data.name,
        whatsapp: parsed.data.whatsapp,
        password: parsed.data.password,
      });
    } catch {
      // Error surfaced via error prop
    }
  };

  if (!token || isPreviewError) {
    return (
      <AuthShell
        title="Undangan Tidak Valid"
        subtitle="Undangan tidak ditemukan atau telah kedaluwarsa. Minta pemilik organisasi mengirim ulang undangan."
      >
        <Link
          href="/login"
          className="inline-flex w-full min-h-[44px] items-center justify-center rounded-xl bg-secondary text-foreground text-xs font-semibold hover:bg-accent transition-colors cursor-pointer"
        >
          Ke Halaman Masuk
        </Link>
      </AuthShell>
    );
  }

  if (isPreviewLoading) {
    return (
      <AuthShell title="Memuat Undangan" subtitle="Memeriksa validitas undangan organisasi...">
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </AuthShell>
    );
  }

  const roleLabel = preview?.role === "client_owner" ? "Pemilik Organisasi" : "Anggota Tim";

  return (
    <AuthShell
      title="Terima Undangan"
      subtitle={
        preview
          ? `Anda diundang bergabung ke ${preview.org_name || "organisasi"} sebagai ${roleLabel} (${preview.email}).`
          : "Lengkapi profil Anda untuk mulai menggunakan portal."
      }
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

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <FieldGroup className="space-y-4">
          <Field>
            <FieldLabel htmlFor="invite-name" required>
              Nama Lengkap
            </FieldLabel>
            <Input
              ref={nameRef}
              id="invite-name"
              name="name"
              autoComplete="name"
              placeholder="Nama lengkap Anda"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }));
              }}
              aria-invalid={Boolean(fieldErrors.name)}
              required
            />
            {fieldErrors.name && <FieldError>{fieldErrors.name}</FieldError>}
          </Field>

          <Field>
            <FieldLabel htmlFor="invite-whatsapp" required>
              Nomor WhatsApp
            </FieldLabel>
            <Input
              ref={whatsappRef}
              id="invite-whatsapp"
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
                if (fieldErrors.whatsapp)
                  setFieldErrors((prev) => ({ ...prev, whatsapp: undefined }));
              }}
              aria-invalid={Boolean(fieldErrors.whatsapp)}
              required
            />
            <FieldDescription>Nomor aktif untuk dihubungi tim GiLabs.</FieldDescription>
            {fieldErrors.whatsapp && <FieldError>{fieldErrors.whatsapp}</FieldError>}
          </Field>

          <Field>
            <FieldLabel htmlFor="invite-password" required>
              Kata Sandi
            </FieldLabel>
            <Input
              ref={passwordRef}
              id="invite-password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimal 10 karakter"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password)
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              required
            />
            <FieldDescription>Minimal 10 karakter untuk akun baru.</FieldDescription>
            {fieldErrors.password && <FieldError>{fieldErrors.password}</FieldError>}
          </Field>

          <Field>
            <FieldLabel htmlFor="invite-confirm-password" required>
              Konfirmasi Kata Sandi
            </FieldLabel>
            <Input
              ref={confirmRef}
              id="invite-confirm-password"
              name="confirm_password"
              type="password"
              autoComplete="new-password"
              placeholder="Ulangi kata sandi"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirm_password)
                  setFieldErrors((prev) => ({ ...prev, confirm_password: undefined }));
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
          isLoading={isSubmitting}
          className="w-full min-h-[44px] rounded-xl font-semibold"
        >
          Gabung Organisasi
        </Button>
      </form>
    </AuthShell>
  );
}
