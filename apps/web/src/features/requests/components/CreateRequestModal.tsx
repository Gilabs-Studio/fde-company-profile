import * as React from "react";
import { Modal } from "@/components/ui/modal";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export interface CreateRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: { title: string; kind: string; priority: string; description: string }) => void;
  isLoading: boolean;
}

export function CreateRequestModal({ isOpen, onClose, onSubmit, isLoading }: CreateRequestModalProps) {
  const [title, setTitle] = React.useState("");
  const [kind, setKind] = React.useState("feature");
  const [priority, setPriority] = React.useState("normal");
  const [description, setDescription] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ title, kind, priority, description });
    setTitle("");
    setDescription("");
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Buat Request Baru">
      <form onSubmit={handleSubmit} className="space-y-4 mt-2">
        <FieldGroup className="space-y-3">
          <Field>
            <FieldLabel htmlFor="title" required>
              Judul
            </FieldLabel>
            <Input
              id="title"
              placeholder="Contoh: Integrasi payment gateway"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel htmlFor="kind">Kategori</FieldLabel>
              <select
                id="kind"
                value={kind}
                onChange={(e) => setKind(e.target.value)}
                className="flex h-9 w-full rounded-xl bg-secondary px-3 py-1 text-xs text-foreground border border-transparent focus:outline-none cursor-pointer"
              >
                <option value="feature">Fitur</option>
                <option value="bug">Bug</option>
                <option value="improvement">Peningkatan</option>
                <option value="integration">Integrasi</option>
              </select>
            </Field>

            <Field>
              <FieldLabel htmlFor="priority">Prioritas</FieldLabel>
              <select
                id="priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="flex h-9 w-full rounded-xl bg-secondary px-3 py-1 text-xs text-foreground border border-transparent focus:outline-none cursor-pointer"
              >
                <option value="low">Rendah</option>
                <option value="normal">Normal</option>
                <option value="high">Tinggi</option>
                <option value="urgent">Mendesak</option>
              </select>
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="description">Deskripsi</FieldLabel>
            <textarea
              id="description"
              rows={3}
              placeholder="Detail kebutuhan pengerjaan..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="flex w-full rounded-xl bg-secondary p-3 text-xs text-foreground placeholder:text-muted-foreground border border-transparent focus:outline-none transition-all resize-none"
            />
          </Field>
        </FieldGroup>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" variant="default" size="sm" isLoading={isLoading}>
            Kirim Request
          </Button>
        </div>
      </form>
    </Modal>
  );
}
