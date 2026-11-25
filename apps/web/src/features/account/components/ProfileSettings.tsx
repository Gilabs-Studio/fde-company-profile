import * as React from "react";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export interface ProfileSettingsProps {
  user?: { name: string; email: string } | null;
  onUpdateProfile: (values: { name: string }) => void;
  isLoading: boolean;
}

export function ProfileSettings({ user, onUpdateProfile, isLoading }: ProfileSettingsProps) {
  const [name, setName] = React.useState(user?.name || "");

  React.useEffect(() => {
    if (user?.name) {
      setName(user.name);
    }
  }, [user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({ name });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-foreground tracking-tight">Pengaturan</h1>
        <p className="text-xs text-muted-foreground">Profil dan preferensi akun</p>
      </div>

      <div className="p-6 rounded-2xl bg-card max-w-xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <FieldGroup className="space-y-3">
            <Field>
              <FieldLabel htmlFor="profile-name">Nama Lengkap</FieldLabel>
              <Input
                id="profile-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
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

          <Button type="submit" variant="default" size="sm" isLoading={isLoading}>
            Simpan Perubahan
          </Button>
        </form>
      </div>
    </div>
  );
}
