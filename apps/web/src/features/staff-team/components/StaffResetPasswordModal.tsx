import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, Eye, EyeOff, RefreshCw } from "lucide-react";
import { useForm } from "react-hook-form";
import { Modal } from "@/components/ui/modal";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/shared/lib/cn";
import {
  resetStaffPasswordSchema,
  type ResetStaffPasswordSchema,
} from "../schemas/staffTeam.schema";
import type { ResetStaffPasswordPayload, StaffMember } from "../types/staffTeam.types";

export interface StaffResetPasswordModalProps {
  isOpen: boolean;
  member: StaffMember | null;
  isSubmitting: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onSubmit: (id: string, payload: ResetStaffPasswordPayload) => Promise<unknown> | void;
}

function generateTempPassword(): string {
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

export function StaffResetPasswordModal({
  isOpen,
  member,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: StaffResetPasswordModalProps) {
  const [showPassword, setShowPassword] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  const form = useForm<ResetStaffPasswordSchema>({
    resolver: zodResolver(resetStaffPasswordSchema),
    mode: "onTouched",
    defaultValues: {
      mode: "set",
      new_password: "",
    },
  });

  React.useEffect(() => {
    if (isOpen) {
      setShowPassword(false);
      setCopied(false);
      form.reset({ mode: "set", new_password: "" });
    }
  }, [form, isOpen]);

  const currentMode = form.watch("mode");

  const handleGenerate = () => {
    const next = generateTempPassword();
    form.setValue("new_password", next, { shouldValidate: true, shouldDirty: true });
    setShowPassword(true);
    setCopied(false);
  };

  const handleCopy = async () => {
    const val = form.getValues("new_password");
    if (!val || typeof navigator === "undefined" || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(val);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard rejection
    }
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    if (!member) return;
    await onSubmit(member.id, {
      mode: values.mode,
      new_password: values.mode === "set" ? values.new_password : undefined,
    });
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Atur Ulang Kata Sandi"
      description={
        member ? `Kelola akses masuk untuk ${member.name} (${member.email}).` : undefined
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {errorMessage && (
          <div role="alert" className="p-3 rounded-xl bg-danger-subtle text-destructive text-xs">
            {errorMessage}
          </div>
        )}

        <fieldset className="space-y-2">
          <legend className="text-xs font-medium text-foreground">Metode Reset</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(
              [
                {
                  value: "set",
                  title: "Atur Sandi Langsung",
                  desc: "Tetapkan sandi baru & cabut semua sesi aktif.",
                },
                {
                  value: "email",
                  title: "Kirim Tautan Email",
                  desc: "Kirim tautan reset berlaku 1 jam ke email staf.",
                },
              ] as const
            ).map((opt) => {
              const selected = currentMode === opt.value;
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
                    {...form.register("mode")}
                  />
                  <span className="space-y-0.5">
                    <span className="block text-xs font-semibold text-foreground">{opt.title}</span>
                    <span className="block text-xs text-muted-foreground">{opt.desc}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {currentMode === "set" && (
          <Field>
            <div className="flex items-center justify-between gap-2">
              <FieldLabel htmlFor="staff-reset-new-password" required>
                Kata Sandi Baru
              </FieldLabel>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleGenerate}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  <span>Buat Otomatis</span>
                </button>
                {form.watch("new_password") && (
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {copied ? (
                      <Check className="h-3 w-3 text-success" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>{copied ? "Disalin" : "Salin"}</span>
                  </button>
                )}
              </div>
            </div>
            <div className="relative">
              <Input
                id="staff-reset-new-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                autoFocus
                placeholder="Minimal 10 karakter"
                className="pr-10"
                aria-invalid={Boolean(form.formState.errors.new_password)}
                {...form.register("new_password")}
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
            {form.formState.errors.new_password && (
              <FieldError>{form.formState.errors.new_password.message}</FieldError>
            )}
          </Field>
        )}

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
            {currentMode === "set" ? "Simpan Sandi Baru" : "Kirim Tautan Reset"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
