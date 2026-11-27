import * as React from "react";
import { Modal } from "@/components/ui/modal";
import { FieldGroup, Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export interface CreateRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: {
    title: string;
    kind: string;
    priority: string;
    description: string;
  }) => Promise<unknown> | void;
  isLoading: boolean;
  errorMessage?: string | null;
}

export function CreateRequestModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading,
  errorMessage,
}: CreateRequestModalProps) {
  const [title, setTitle] = React.useState("");
  const [kind, setKind] = React.useState("feature");
  const [priority, setPriority] = React.useState("normal");
  const [description, setDescription] = React.useState("");
  const [titleError, setTitleError] = React.useState<string | undefined>();
  const titleRef = React.useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setTitleError("Judul request minimal 3 karakter.");
      titleRef.current?.focus();
      return;
    }
    setTitleError(undefined);
    try {
      await onSubmit({ title: title.trim(), kind, priority, description: description.trim() });
      setTitle("");
      setDescription("");
    } catch {
      // Preserve form state so the user can retry without losing input
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Buat Request Baru">
      <form onSubmit={handleSubmit} noValidate className="space-y-4 mt-2">
        {errorMessage && (
          <div role="alert" className="p-3 rounded-xl bg-destructive/10 text-destructive text-xs">
            {errorMessage}
          </div>
        )}

        <FieldGroup className="space-y-3">
          <Field>
            <FieldLabel htmlFor="req-title" required>
              Judul
            </FieldLabel>
            <Input
              ref={titleRef}
              id="req-title"
              placeholder="Contoh: Buku Besar, Kasir, Katalog Produk"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError) setTitleError(undefined);
              }}
              aria-invalid={Boolean(titleError)}
              required
            />
            {titleError && <FieldError>{titleError}</FieldError>}
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel htmlFor="req-kind">Kategori</FieldLabel>
              <select
                id="req-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value)}
                className="flex h-10 w-full rounded-xl bg-secondary px-3 py-1 text-xs text-foreground border border-border/50 focus:outline-none cursor-pointer"
              >
                <option value="feature">Fitur</option>
                <option value="bug">Bug</option>
                <option value="improvement">Peningkatan</option>
                <option value="integration">Integrasi</option>
              </select>
            </Field>

            <Field>
              <FieldLabel htmlFor="req-priority">Prioritas</FieldLabel>
              <select
                id="req-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="flex h-10 w-full rounded-xl bg-secondary px-3 py-1 text-xs text-foreground border border-border/50 focus:outline-none cursor-pointer"
              >
                <option value="low">Rendah</option>
                <option value="normal">Normal</option>
                <option value="high">Tinggi</option>
                <option value="urgent">Mendesak</option>
              </select>
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="req-description">Deskripsi</FieldLabel>
            <textarea
              id="req-description"
              rows={3}
              placeholder="Detail kebutuhan pengerjaan dan acceptance criteria..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="flex w-full rounded-xl bg-secondary p-3 text-xs text-foreground placeholder:text-muted-foreground border border-border/50 focus:outline-none transition-all resize-y"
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
