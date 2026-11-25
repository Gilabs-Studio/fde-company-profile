import * as React from "react";
import { FieldGroup, Field, FieldLabel, FieldDescription, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { organizationSchema } from "../schemas/account.schema";
import type { OrganizationData } from "../types/account.types";

export interface OrganizationSettingsProps {
  org?: OrganizationData | null;
  canUpdateOrg: boolean;
  onUpdateOrgName: (values: { name: string }) => void;
  isUpdating: boolean;
  successMessage?: string | null;
  errorMessage?: string | null;
}

export function OrganizationSettings({
  org,
  canUpdateOrg,
  onUpdateOrgName,
  isUpdating,
  successMessage,
  errorMessage,
}: OrganizationSettingsProps) {
  const [name, setName] = React.useState(org?.name || "");
  const [nameError, setNameError] = React.useState<string | undefined>();
  const nameRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (org?.name) setName(org.name);
  }, [org]);

  if (!org) {
    return (
      <div className="p-6 text-xs text-muted-foreground">
        Akun Anda tidak terikat ke organisasi klien.
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = organizationSchema.safeParse({ name });
    if (!parsed.success) {
      setNameError(parsed.error.issues[0]?.message);
      nameRef.current?.focus();
      return;
    }
    setNameError(undefined);
    onUpdateOrgName(parsed.data);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5">
      {errorMessage && (
        <div role="alert" className="p-3 rounded-xl bg-destructive/10 text-destructive text-xs">
          {errorMessage}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-border/40 text-xs">
        <div className="space-y-0.5">
          <div className="text-muted-foreground">Slug Organisasi</div>
          <div className="font-mono text-foreground">{org.slug}</div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{org.active_slot_limit} Slot Aktif</Badge>
          <Badge variant={org.status === "active" ? "success" : "destructive"}>
            {org.status === "active" ? "Aktif" : "Ditangguhkan"}
          </Badge>
        </div>
      </div>

      <FieldGroup className="space-y-4">
        <Field>
          <FieldLabel htmlFor="org-name" required>
            Nama Usaha / Organisasi
          </FieldLabel>
          <Input
            ref={nameRef}
            id="org-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError(undefined);
            }}
            disabled={!canUpdateOrg}
            aria-invalid={Boolean(nameError)}
            required
          />
          {!canUpdateOrg && (
            <FieldDescription>Hanya pemilik organisasi yang dapat mengubah nama usaha.</FieldDescription>
          )}
          {nameError && <FieldError>{nameError}</FieldError>}
        </Field>
      </FieldGroup>

      {canUpdateOrg && (
        <div className="flex items-center gap-3 pt-1">
          <Button type="submit" variant="default" size="sm" isLoading={isUpdating} className="min-h-[44px] sm:min-h-0 px-5">
            Simpan
          </Button>
          {successMessage && <span className="text-xs text-success">{successMessage}</span>}
        </div>
      )}
    </form>
  );
}
