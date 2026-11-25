import * as React from "react";
import { FieldGroup, Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { profileSchema } from "../schemas/account.schema";

export interface ProfileSettingsProps {
  user?: { name: string; email: string } | null;
  onUpdateProfile: (values: { name: string }) => void;
  isLoading: boolean;
  successMessage?: string | null;
  errorMessage?: string | null;
}

export function ProfileSettings({
  user,
  onUpdateProfile,
  isLoading,
  successMessage,
  errorMessage,
}: ProfileSettingsProps) {
  const [name, setName] = React.useState(user?.name || "");
  const [nameError, setNameError] = React.useState<string | undefined>();
  const nameRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (user?.name) {
      setName(user.name);
    }
  }, [user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = profileSchema.safeParse({ name });
    if (!parsed.success) {
      setNameError(parsed.error.issues[0]?.message);
      nameRef.current?.focus();
      return;
    }
    setNameError(undefined);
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
            autoComplete="name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError(undefined);
            }}
            aria-invalid={Boolean(nameError)}
            required
          />
          {nameError && <FieldError>{nameError}</FieldError>}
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
