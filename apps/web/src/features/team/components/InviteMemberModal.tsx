import * as React from "react";
import { Modal } from "@/components/ui/modal";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export interface InviteMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: { email: string; role: string }) => void;
  isLoading: boolean;
}

export function InviteMemberModal({ isOpen, onClose, onSubmit, isLoading }: InviteMemberModalProps) {
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState("client_member");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ email, role });
    setEmail("");
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Undang Anggota Tim">
      <form onSubmit={handleSubmit} className="space-y-4 mt-2">
        <FieldGroup className="space-y-3">
          <Field>
            <FieldLabel htmlFor="invite-email" required>
              Alamat Email
            </FieldLabel>
            <Input
              id="invite-email"
              type="email"
              placeholder="rekan@perusahaan.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="invite-role">Peran</FieldLabel>
            <select
              id="invite-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="flex h-9 w-full rounded-xl bg-secondary px-3 py-1 text-xs text-foreground border border-transparent focus:outline-none cursor-pointer"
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
