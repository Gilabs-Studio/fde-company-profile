import * as React from "react";
import { FieldGroup, Field, FieldLabel, FieldDescription, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { profileSchema } from "../schemas/account.schema";

export interface ProfileSettingsProps {
  user?: { name: string; email: string; whatsapp?: string } | null;
  isAdmin?: boolean;
  onUpdateProfile: (values: { name: string; whatsapp?: string }) => void;
  isLoading: boolean;
  successMessage?: string | null;
  errorMessage?: string | null;
}

export function ProfileSettings({
  user,
  isAdmin = false,
  onUpdateProfile,
  isLoading,
  successMessage,
  errorMessage,
}: ProfileSettingsProps) {
  const [name, setName] = React.useState(user?.name || "");
  const [whatsapp, setWhatsapp] = React.useState(user?.whatsapp || "");
  const [fieldErrors, setFieldErrors] = React.useState<{ name?: string; whatsapp?: string }>({});
  const nameRef = React.useRef<HTMLInputElement>(null);
  const whatsappRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (user?.name !== undefined) {
      setName(user.name);
    }
    if (user?.whatsapp !== undefined) {
      setWhatsapp(user.whatsapp || "");
    }
  }, [user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = profileSchema.safeParse({ name, whatsapp });
    if (!parsed.success) {
      const next: { name?: string; whatsapp?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as "name" | "whatsapp";
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      if (next.name) nameRef.current?.focus();
      else if (next.whatsapp) whatsappRef.current?.focus();
      return;
    }
    setFieldErrors({});
    onUpdateProfile(parsed.data);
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
          <FieldLabel htmlFor="profile-name" required>
            Nama Lengkap
          </FieldLabel>
          <Input
            ref={nameRef}
            id="profile-name"
            name="name"
            autoComplete="name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
            }}
            aria-invalid={Boolean(fieldErrors.name)}
            required
          />
          {fieldErrors.name && <FieldError>{fieldErrors.name}</FieldError>}
        </Field>

        <Field>
          <FieldLabel htmlFor="profile-whatsapp">Nomor WhatsApp</FieldLabel>
          <Input
            ref={whatsappRef}
            id="profile-whatsapp"
            name="whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="081234567890"
            value={whatsapp}
            onChange={(e) => {
              setWhatsapp(e.target.value);
              if (fieldErrors.whatsapp) setFieldErrors((p) => ({ ...p, whatsapp: undefined }));
            }}
            aria-invalid={Boolean(fieldErrors.whatsapp)}
          />
          <FieldDescription>
            {isAdmin
              ? "Sebagai Admin GiLabs, nomor WhatsApp ini juga otomatis dipakai untuk tombol Chat Admin (wa.me) bagi klien di halaman konsultasi."
              : "Nomor WhatsApp aktif untuk koordinasi project bersama tim GiLabs."}
          </FieldDescription>
          {fieldErrors.whatsapp && <FieldError>{fieldErrors.whatsapp}</FieldError>}
        </Field>

        <Field>
          <FieldLabel htmlFor="profile-email">Email</FieldLabel>
          <Input
            id="profile-email"
            type="email"
            value={user?.email || ""}
            disabled
            className="opacity-60 cursor-not-allowed"
          />
        </Field>
      </FieldGroup>

      <div className="flex items-center gap-3 pt-1">
        <Button type="submit" variant="default" size="sm" isLoading={isLoading} className="min-h-[44px] sm:min-h-0 px-5">
          Simpan
        </Button>
        {successMessage && <span className="text-xs text-success">{successMessage}</span>}
      </div>
    </form>
  );
}
