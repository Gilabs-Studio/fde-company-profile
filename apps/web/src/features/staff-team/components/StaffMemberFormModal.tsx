import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, Eye, EyeOff, RefreshCw } from "lucide-react";
import { useForm } from "react-hook-form";
import { Modal } from "@/components/ui/modal";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/shared/lib/cn";
import {
  createStaffMemberSchema,
  updateStaffMemberSchema,
  type CreateStaffMemberSchema,
  type UpdateStaffMemberSchema,
} from "../schemas/staffTeam.schema";
import type {
  CreateStaffMemberPayload,
  StaffMember,
  UpdateStaffMemberPayload,
} from "../types/staffTeam.types";

export interface StaffMemberFormModalProps {
  isOpen: boolean;
  mode: "create" | "edit";
  initialMember?: StaffMember | null;
  isSelf?: boolean;
  isSubmitting: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onCreate: (payload: CreateStaffMemberPayload) => Promise<unknown> | void;
  onUpdate: (id: string, payload: UpdateStaffMemberPayload) => Promise<unknown> | void;
}

function generateStrongPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
  const bytes = new Uint32Array(14);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * chars.length);
    }
  }
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export function StaffMemberFormModal({
  isOpen,
  mode,
  initialMember,
  isSelf = false,
  isSubmitting,
  errorMessage,
  onClose,
  onCreate,
  onUpdate,
}: StaffMemberFormModalProps) {
  const [showPassword, setShowPassword] = React.useState(false);
  const [copiedPassword, setCopiedPassword] = React.useState(false);

  const createForm = useForm<CreateStaffMemberSchema>({
    resolver: zodResolver(createStaffMemberSchema),
    mode: "onTouched",
    defaultValues: {
      name: "",
      email: "",
      whatsapp: "",
      staff_role: "staff_engineer",
      password: "",
      send_welcome_email: true,
    },
  });

  const editForm = useForm<UpdateStaffMemberSchema>({
    resolver: zodResolver(updateStaffMemberSchema),
    mode: "onTouched",
    defaultValues: {
      name: initialMember?.name || "",
      whatsapp: initialMember?.whatsapp || "",
      staff_role: initialMember?.staff_role || "staff_engineer",
      status: initialMember?.status || "active",
    },
  });

  React.useEffect(() => {
    if (!isOpen) return;
    setShowPassword(false);
    setCopiedPassword(false);
    if (mode === "create") {
      createForm.reset({
        name: "",
        email: "",
        whatsapp: "",
        staff_role: "staff_engineer",
        password: "",
        send_welcome_email: true,
      });
    } else if (initialMember) {
      editForm.reset({
        name: initialMember.name,
        whatsapp: initialMember.whatsapp || "",
        staff_role: initialMember.staff_role,
        status: initialMember.status,
      });
    }
  }, [createForm, editForm, initialMember, isOpen, mode]);

  const handleGeneratePassword = () => {
    const next = generateStrongPassword();
    createForm.setValue("password", next, { shouldValidate: true, shouldDirty: true });
    setShowPassword(true);
    setCopiedPassword(false);
  };

  const handleCopyPassword = async () => {
    const val = createForm.getValues("password");
    if (!val || typeof navigator === "undefined" || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(val);
      setCopiedPassword(true);
      window.setTimeout(() => setCopiedPassword(false), 2000);
    } catch {
      // Ignore clipboard rejection
    }
  };

  const submitCreate = createForm.handleSubmit(async (values) => {
    await onCreate({
      name: values.name,
      email: values.email,
      whatsapp: values.whatsapp || "",
      staff_role: values.staff_role,
      password: values.password,
      send_welcome_email: values.send_welcome_email,
    });
  });

  const submitEdit = editForm.handleSubmit(async (values) => {
    if (!initialMember) return;
    await onUpdate(initialMember.id, {
      name: values.name,
      whatsapp: values.whatsapp || "",
      staff_role: values.staff_role,
      status: values.status,
    });
  });

  const isDirty = mode === "create" ? createForm.formState.isDirty : editForm.formState.isDirty;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      preventCloseWhenDirty={isDirty && !isSubmitting}
      title={mode === "create" ? "Daftarkan Anggota Tim Baru" : "Edit Anggota Tim"}
      description={
        mode === "create"
          ? "Buat akun developer atau administrator sistem internal GiLabs."
          : `Perbarui profil, peran akses, atau status akun ${initialMember?.email || ""}.`
      }
    >
      {mode === "create" ? (
        <form onSubmit={submitCreate} noValidate className="space-y-4">
          {errorMessage && (
            <div role="alert" className="p-3 rounded-xl bg-danger-subtle text-destructive text-xs">
              {errorMessage}
            </div>
          )}

          <FieldGroup className="space-y-3.5">
            <Field>
              <FieldLabel htmlFor="staff-create-name" required>
                Nama Lengkap
              </FieldLabel>
              <Input
                id="staff-create-name"
                type="text"
                autoComplete="name"
                placeholder="Contoh: Raka Pratama"
                autoFocus
                aria-invalid={Boolean(createForm.formState.errors.name)}
                {...createForm.register("name")}
              />
              {createForm.formState.errors.name && (
                <FieldError>{createForm.formState.errors.name.message}</FieldError>
              )}
            </Field>

            <Field>
              <FieldLabel htmlFor="staff-create-email" required>
                Alamat Email Kerja
              </FieldLabel>
              <Input
                id="staff-create-email"
                type="email"
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="developer@gilabs.id"
                aria-invalid={Boolean(createForm.formState.errors.email)}
                {...createForm.register("email")}
              />
              {createForm.formState.errors.email && (
                <FieldError>{createForm.formState.errors.email.message}</FieldError>
              )}
            </Field>

            <Field>
              <FieldLabel htmlFor="staff-create-whatsapp">Nomor WhatsApp</FieldLabel>
              <Input
                id="staff-create-whatsapp"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="081234567890"
                aria-invalid={Boolean(createForm.formState.errors.whatsapp)}
                {...createForm.register("whatsapp")}
              />
              <FieldDescription>Opsional, untuk koordinasi internal tim.</FieldDescription>
              {createForm.formState.errors.whatsapp && (
                <FieldError>{createForm.formState.errors.whatsapp.message}</FieldError>
              )}
            </Field>

            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-foreground">
                Peran Akses <span className="text-destructive">*</span>
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    {
                      value: "staff_engineer",
                      title: "Developer (Engineer)",
                      desc: "Akses proyek, workspace, aset, jadwal, dan aplikasi.",
                    },
                    {
                      value: "staff_admin",
                      title: "Admin Sistem",
                      desc: "Akses klien, billing, keluhan, dan manajemen tim.",
                    },
                  ] as const
                ).map((opt) => {
                  const selected = createForm.watch("staff_role") === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={cn(
                        "flex items-start gap-2.5 p-3 rounded-xl border transition-colors cursor-pointer",
                        selected
                          ? "border-primary bg-secondary"
                          : "border-border hover:border-border-strong"
                      )}
                    >
                      <input
                        type="radio"
                        value={opt.value}
                        className="mt-0.5 cursor-pointer"
                        {...createForm.register("staff_role")}
                      />
                      <span className="space-y-0.5">
                        <span className="block text-xs font-semibold text-foreground">
                          {opt.title}
                        </span>
                        <span className="block text-xs text-muted-foreground">{opt.desc}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <Field>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="staff-create-password" required>
                  Kata Sandi Awal
                </FieldLabel>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleGeneratePassword}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    <span>Buat Otomatis</span>
                  </button>
                  {createForm.watch("password") && (
                    <button
                      type="button"
                      onClick={() => void handleCopyPassword()}
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {copiedPassword ? (
                        <Check className="h-3 w-3 text-success" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{copiedPassword ? "Disalin" : "Salin"}</span>
                    </button>
                  )}
                </div>
              </div>
              <div className="relative">
                <Input
                  id="staff-create-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Minimal 10 karakter"
                  className="pr-10"
                  aria-invalid={Boolean(createForm.formState.errors.password)}
                  {...createForm.register("password")}
                />
                <button
                  type="button"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {createForm.formState.errors.password && (
                <FieldError>{createForm.formState.errors.password.message}</FieldError>
              )}
            </Field>

            <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 cursor-pointer"
                {...createForm.register("send_welcome_email")}
              />
              <span className="text-xs text-muted-foreground">
                Kirim email pemberitahuan pendaftaran akun ke alamat email staf (tanpa menyertakan sandi).
              </span>
            </label>
          </FieldGroup>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onClose}
              className="min-h-[44px] sm:min-h-9"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="default"
              size="sm"
              isLoading={isSubmitting}
              className="min-h-[44px] sm:min-h-9"
            >
              Daftarkan Akun
            </Button>
          </div>
        </form>
      ) : (
        <form onSubmit={submitEdit} noValidate className="space-y-4">
          {errorMessage && (
            <div role="alert" className="p-3 rounded-xl bg-danger-subtle text-destructive text-xs">
              {errorMessage}
            </div>
          )}

          <FieldGroup className="space-y-3.5">
            <Field>
              <FieldLabel htmlFor="staff-edit-name" required>
                Nama Lengkap
              </FieldLabel>
              <Input
                id="staff-edit-name"
                type="text"
                autoComplete="name"
                autoFocus
                aria-invalid={Boolean(editForm.formState.errors.name)}
                {...editForm.register("name")}
              />
              {editForm.formState.errors.name && (
                <FieldError>{editForm.formState.errors.name.message}</FieldError>
              )}
            </Field>

            <Field>
              <FieldLabel htmlFor="staff-edit-whatsapp">Nomor WhatsApp</FieldLabel>
              <Input
                id="staff-edit-whatsapp"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="081234567890"
                aria-invalid={Boolean(editForm.formState.errors.whatsapp)}
                {...editForm.register("whatsapp")}
              />
              {editForm.formState.errors.whatsapp && (
                <FieldError>{editForm.formState.errors.whatsapp.message}</FieldError>
              )}
            </Field>

            <fieldset className="space-y-2" disabled={isSelf}>
              <legend className="text-xs font-medium text-foreground">
                Peran Akses
                {isSelf ? " (tidak dapat mengubah peran sendiri)" : ""}
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    { value: "staff_engineer", title: "Developer (Engineer)" },
                    { value: "staff_admin", title: "Admin Sistem" },
                  ] as const
                ).map((opt) => {
                  const selected = editForm.watch("staff_role") === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={cn(
                        "flex items-center gap-2.5 p-3 rounded-xl border transition-colors",
                        isSelf ? "opacity-60 cursor-not-allowed" : "cursor-pointer",
                        selected
                          ? "border-primary bg-secondary"
                          : "border-border hover:border-border-strong"
                      )}
                    >
                      <input
                        type="radio"
                        value={opt.value}
                        disabled={isSelf}
                        {...editForm.register("staff_role")}
                      />
                      <span className="text-xs font-semibold text-foreground">{opt.title}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-2" disabled={isSelf}>
              <legend className="text-xs font-medium text-foreground">
                Status Akun
                {isSelf ? " (tidak dapat menonaktifkan akun sendiri)" : ""}
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { value: "active", title: "Aktif" },
                    { value: "suspended", title: "Nonaktif" },
                  ] as const
                ).map((opt) => {
                  const selected = editForm.watch("status") === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={cn(
                        "flex items-center gap-2.5 p-3 rounded-xl border transition-colors",
                        isSelf ? "opacity-60 cursor-not-allowed" : "cursor-pointer",
                        selected
                          ? "border-primary bg-secondary"
                          : "border-border hover:border-border-strong"
                      )}
                    >
                      <input
                        type="radio"
                        value={opt.value}
                        disabled={isSelf}
                        {...editForm.register("status")}
                      />
                      <span className="text-xs font-semibold text-foreground">{opt.title}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </FieldGroup>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onClose}
              className="min-h-[44px] sm:min-h-9"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="default"
              size="sm"
              isLoading={isSubmitting}
              className="min-h-[44px] sm:min-h-9"
            >
              Simpan Perubahan
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
