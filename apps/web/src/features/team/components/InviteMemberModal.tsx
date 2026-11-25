import * as React from "react";
import { Modal } from "@/components/ui/modal";
import { FieldGroup, Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { inviteMemberSchema } from "../schemas/team.schema";

export interface InviteMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: { email: string; role: string }) => void;
  isLoading: boolean;
  errorMessage?: string | null;
}

export function InviteMemberModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading,
  errorMessage,
}: InviteMemberModalProps) {
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState("client_member");
  const [emailError, setEmailError] = React.useState<string | undefined>();
  const emailRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!isOpen) {
      setEmailError(undefined);
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = inviteMemberSchema.safeParse({ email, role });
    if (!parsed.success) {
      setEmailError(parsed.error.issues[0]?.message);
      emailRef.current?.focus();
      return;
    }
    setEmailError(undefined);
    onSubmit(parsed.data);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Undang Anggota Tim">
      <form onSubmit={handleSubmit} noValidate className="space-y-4 mt-2">
        {errorMessage && (
          <div role="alert" className="p-3 rounded-xl bg-destructive/10 text-destructive text-xs">
            {errorMessage}
          </div>
        )}

        <FieldGroup className="space-y-3">
          <Field>
            <FieldLabel htmlFor="invite-email" required>
              Alamat Email
            </FieldLabel>
            <Input
              ref={emailRef}
              id="invite-email"
              type="email"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="rekan@perusahaan.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(undefined);
              }}
              aria-invalid={Boolean(emailError)}
              required
            />
            {emailError && <FieldError>{emailError}</FieldError>}
          </Field>

          <Field>
            <FieldLabel htmlFor="invite-role">Peran</FieldLabel>
            <select
              id="invite-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="flex h-10 w-full rounded-xl bg-secondary px-3 py-1 text-xs text-foreground border border-border/50 focus:outline-none cursor-pointer"
            >
              <option value="client_member">Member (Akses Penuh Tasks & Delivery)</option>
              <option value="client_owner">Owner (Akses Billing & Manajemen Tim)</option>
            </select>
          </Field>
        </FieldGroup>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" variant="default" size="sm" isLoading={isLoading}>
            Kirim Undangan
          </Button>
        </div>
      </form>
    </Modal>
  );
}
