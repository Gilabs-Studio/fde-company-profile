"use client";

import * as React from "react";
import { Check, CheckCircle2, ExternalLink, FileUp, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/routing";
import { FieldGroup, Field, FieldLabel, FieldDescription, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/shared/lib/cn";
import { FileUploadPreview } from "@/shared/ui/file-preview";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import { LandingBrandLogo } from "./LandingBrandLogo";
import { formatIDR, formatDateID } from "@/shared/lib/format";
import { checkoutGuestSchema } from "../schemas/checkout.schema";
import type {
  CheckoutGuestRequest,
  CheckoutInvoice,
  LandingPlan,
  LandingPlanCode,
} from "../types/landing.types";

export interface CheckoutViewProps {
  plans: LandingPlan[];
  selectedPlanCode: LandingPlanCode;
  onSelectPlan: (code: LandingPlanCode) => void;
  isAuthenticated: boolean;
  user?: { name: string; email: string; whatsapp?: string } | null;
  organization?: { name: string } | null;
  onLogout?: () => Promise<void> | void;
  onGuestCheckout: (payload: CheckoutGuestRequest) => Promise<unknown> | void;
  onAuthenticatedCheckout: (planCode: LandingPlanCode) => Promise<unknown> | void;
  createdInvoice: CheckoutInvoice | null;
  proofSubmitted: boolean;
  onRetryXendit: (invoiceId: string) => Promise<unknown> | void;
  onUploadProof: (args: { invoiceId: string; file: File; amount: number }) => Promise<unknown> | void;
  isSubmitting: boolean;
  isRetryingXendit: boolean;
  isUploadingProof: boolean;
  errorMessage?: string | null;
}

export function CheckoutView({
  plans,
  selectedPlanCode,
  onSelectPlan,
  isAuthenticated,
  user,
  organization,
  onLogout,
  onGuestCheckout,
  onAuthenticatedCheckout,
  createdInvoice,
  proofSubmitted,
  onRetryXendit,
  onUploadProof,
  isSubmitting,
  isRetryingXendit,
  isUploadingProof,
  errorMessage,
}: CheckoutViewProps) {
  const selectedPlan = plans.find((p) => p.code === selectedPlanCode) || plans[0];

  const [email, setEmail] = React.useState("");
  const [whatsapp, setWhatsapp] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [termsAccepted, setTermsAccepted] = React.useState(true);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string | undefined>>({});
  const [selectedProofFile, setSelectedProofFile] = React.useState<File | null>(null);

  const emailRef = React.useRef<HTMLInputElement>(null);
  const whatsappRef = React.useRef<HTMLInputElement>(null);
  const passwordRef = React.useRef<HTMLInputElement>(null);

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isAuthenticated) {
      if (!termsAccepted) {
        setFieldErrors({ terms_accepted: "Anda harus menyetujui syarat & ketentuan untuk melanjutkan." });
        return;
      }
      setFieldErrors({});
      try {
        await onAuthenticatedCheckout(selectedPlan.code);
      } catch {
        // Error surfaced via toast and errorMessage prop
      }
      return;
    }

    const parsed = checkoutGuestSchema.safeParse({
      email,
      whatsapp,
      password,
      terms_accepted: termsAccepted,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.whatsapp) whatsappRef.current?.focus();
      else if (nextErrors.password) passwordRef.current?.focus();
      return;
    }

    setFieldErrors({});
    try {
      await onGuestCheckout({
        email: parsed.data.email,
        whatsapp: parsed.data.whatsapp,
        password: parsed.data.password,
        plan_code: selectedPlan.code,
      });
    } catch {
      // Error surfaced via toast and errorMessage prop
    }
  };

  const handleProofSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdInvoice || !selectedProofFile) return;
    try {
      await onUploadProof({
        invoiceId: createdInvoice.id,
        file: selectedProofFile,
        amount: createdInvoice.total,
      });
    } catch {
      // Error handled by hook toast
    }
  };

  return (
    <div className="relative min-h-screen bg-background text-foreground flex flex-col overflow-x-hidden">
      {/* Subtle monochrome silk backdrop */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-20" aria-hidden="true">
        <ProgressiveImage
          src="/images/black_silk_curtain_bg.webp"
          alt=""
          width={1376}
          height={768}
          loading="lazy"
          fetchPriority="low"
          decoding="async"
          wrapperClassName="h-full w-full"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/95 to-background" />
      </div>

      {/* Minimal Borderless Navbar (Thread-management checkout style) */}
      <header className="relative z-20 px-6 sm:px-10 lg:px-12 py-5 sm:py-6 max-w-5xl mx-auto w-full flex items-center justify-between">
        <Link href="/" className="flex items-center min-h-11 hover:opacity-80 transition-opacity cursor-pointer">
          <LandingBrandLogo />
        </Link>
        <div className="flex items-center gap-5 text-xs text-muted-foreground">
          {!isAuthenticated ? (
            <Link
              href={`/login?return_url=${encodeURIComponent(`/checkout?plan=${selectedPlan.code}`)}`}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Masuk
            </Link>
          ) : (
            <Link href="/dashboard" className="hover:text-foreground transition-colors cursor-pointer">
              Dashboard
            </Link>
          )}
          <Link href="/" className="hover:text-foreground transition-colors cursor-pointer">
            Beranda
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex-1 px-6 sm:px-10 lg:px-12 py-6 sm:py-10 max-w-5xl mx-auto w-full">
        {createdInvoice ? (
          /* STATE 2: Tagihan siap dibayar via Xendit atau unggah bukti transfer */
          <div className="space-y-8">
            <div className="space-y-2 max-w-2xl">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight leading-tight">
                <span className="text-foreground">Selesaikan pembayaran.</span>{" "}
                <span className="text-muted-foreground">
                  Tagihan {createdInvoice.number} siap dibayar untuk mengaktifkan paket {selectedPlan.name}.
                </span>
              </h1>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Kolom Kiri (7 cols): Detail tagihan & unggah bukti */}
              <div className="lg:col-span-7 space-y-6">
                <div className="threads-container-raised p-6 space-y-5">
                  <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-4">
                    <div>
                      <div className="text-xs text-muted-foreground">Nomor tagihan</div>
                      <div className="text-base font-semibold text-foreground mt-0.5 tabular-nums">
                        {createdInvoice.number}
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-secondary text-xs font-medium text-foreground">
                      Menunggu pembayaran
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <div className="text-muted-foreground">Paket dipilih</div>
                      <div className="font-semibold text-foreground mt-1">{selectedPlan.name}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Total tagihan</div>
                      <div className="font-semibold text-foreground mt-1 tabular-nums">
                        {formatIDR(createdInvoice.total)}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Periode aktif</div>
                      <div className="text-foreground mt-1">
                        {formatDateID(createdInvoice.period_start)} s/d {formatDateID(createdInvoice.period_end)}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Jatuh tempo</div>
                      <div className="text-foreground mt-1">{formatDateID(createdInvoice.due_date)}</div>
                    </div>
                  </div>

                  {createdInvoice.xendit_invoice_url ? (
                    <a
                      href={createdInvoice.xendit_invoice_url}
                      className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>Bayar Xendit</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled={isRetryingXendit}
                      onClick={() => onRetryXendit(createdInvoice.id)}
                      className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <span>{isRetryingXendit ? "Memuat..." : "Bayar Xendit"}</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {/* Upload bukti transfer manual jika diperlukan */}
                <form onSubmit={handleProofSubmit} className="threads-container-raised p-6 space-y-4">
                  <div className="space-y-1">
                    <h2 className="text-sm font-semibold text-foreground">
                      Atau unggah bukti transfer manual
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Jika Anda membayar melalui transfer bank manual, unggah foto atau PDF bukti transfer di sini.
                    </p>
                  </div>

                  {proofSubmitted ? (
                    <div className="flex items-center gap-2.5 p-4 rounded-xl bg-secondary border border-border text-xs text-foreground">
                      <CheckCircle2 className="h-4 w-4 text-success shrink-0" aria-hidden="true" />
                      <span>Bukti transfer telah diterima. Tim kami akan segera memverifikasi tagihan Anda.</span>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <input
                        type="file"
                        accept=".png,.jpg,.jpeg,.pdf"
                        aria-label="Pilih file bukti transfer"
                        onChange={(e) => setSelectedProofFile(e.target.files?.[0] || null)}
                        className="block w-full text-xs text-muted-foreground file:mr-4 file:py-2 file:px-3.5 file:rounded-xl file:border file:border-border file:text-xs file:font-medium file:bg-background file:text-foreground hover:file:border-border-strong cursor-pointer"
                      />
                      <FileUploadPreview
                        file={selectedProofFile}
                        compact
                        onRemove={() => setSelectedProofFile(null)}
                      />
                      <button
                        type="submit"
                        disabled={!selectedProofFile || isUploadingProof}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-secondary hover:bg-secondary-hover text-foreground border border-border text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isUploadingProof ? "Mengunggah..." : "Kirim Bukti"}</span>
                      </button>
                    </div>
                  )}
                </form>
              </div>

              {/* Kolom Kanan (5 cols): Ringkasan akun & pintasan masuk portal */}
              <div className="lg:col-span-5 lg:sticky lg:top-8 space-y-4">
                <div className="threads-container-raised p-6 space-y-5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-success">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Akun organisasi sudah siap</span>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Setelah pembayaran dikonfirmasi, Anda bisa langsung menulis permintaan fitur pertama di portal klien GiLabs.
                  </p>

                  <div className="space-y-2.5 pt-2 border-t border-border/60">
                    <Link
                      href="/dashboard"
                      className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer"
                    >
                      Buka Portal
                    </Link>
                    <Link
                      href="/billing"
                      className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-background hover:bg-secondary text-foreground border border-border text-xs font-medium flex items-center justify-center transition-colors cursor-pointer"
                    >
                      Lihat Tagihan
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* STATE 1: 2-Grid Checkout Form (Desktop 7 cols + 5 cols sticky summary) */
          <div>
            <div className="mb-8 space-y-2 max-w-2xl">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight leading-tight">
                <span className="text-foreground">Mulai berlangganan</span>{" "}
              </h1>
            </div>

            {errorMessage && (
              <div
                role="alert"
                aria-live="polite"
                className="mb-6 p-3.5 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs font-medium"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleCheckoutSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Kolom Kiri (7 cols): Pilihan paket + Form akun */}
              <div className="lg:col-span-7 space-y-6">
                {/* Langkah 1: Pilih Paket */}
                <div className="threads-container-raised p-5 sm:p-6 space-y-4">
                  <span className="text-xs font-semibold text-foreground block">
                    1. Pilih paket
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {plans.map((plan) => {
                      const isSelected = plan.code === selectedPlan.code;
                      return (
                        <button
                          key={plan.code}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => onSelectPlan(plan.code)}
                          className={cn(
                            "p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between gap-3",
                            isSelected
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-background border-border text-muted-foreground hover:border-border-strong hover:text-foreground"
                          )}
                        >
                          <div>
                            <div
                              className={cn(
                                "text-xs font-semibold",
                                isSelected ? "text-primary-foreground" : "text-foreground"
                              )}
                            >
                              {plan.name}
                            </div>
                            <div
                              className={cn(
                                "text-xs mt-0.5",
                                isSelected ? "text-primary-foreground/80" : "text-muted-foreground"
                              )}
                            >
                              {plan.capacityLabel}
                            </div>
                          </div>
                          <div
                            className={cn(
                              "text-xs font-semibold tabular-nums",
                              isSelected ? "text-primary-foreground" : "text-foreground"
                            )}
                          >
                            {formatIDR(plan.priceIDR)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Langkah 2: Detail Akun & Perusahaan */}
                <div className="threads-container-raised p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground block">
                      2. Data akun
                    </span>
                    {!isAuthenticated ? (
                      <Link
                        href={`/login?return_url=${encodeURIComponent(`/checkout?plan=${selectedPlan.code}`)}`}
                        className="text-xs text-muted-foreground hover:text-foreground underline cursor-pointer"
                      >
                        Masuk
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onLogout?.()}
                        className="text-xs text-muted-foreground hover:text-destructive underline cursor-pointer"
                      >
                        Keluar
                      </button>
                    )}
                  </div>

                  {isAuthenticated && user ? (
                    <div className="p-4 rounded-xl bg-background border border-border space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Masuk sebagai</span>
                        <span className="font-semibold text-foreground">{user.name}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Email</span>
                        <span className="text-foreground">{user.email}</span>
                      </div>
                      {user.whatsapp && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-muted-foreground">WhatsApp</span>
                          <span className="text-foreground tabular-nums">{user.whatsapp}</span>
                        </div>
                      )}
                      {organization && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-muted-foreground">Perusahaan</span>
                          <span className="font-medium text-foreground">{organization.name}</span>
                        </div>
                      )}
                      <p className="text-muted-foreground pt-2 border-t border-border/60">
                        Tagihan langganan akan dibuat atas nama perusahaan di atas.
                      </p>
                    </div>
                  ) : (
                    <FieldGroup className="space-y-3.5">
                      <Field>
                        <FieldLabel htmlFor="checkout-email" required>
                          Email
                        </FieldLabel>
                        <Input
                          ref={emailRef}
                          id="checkout-email"
                          name="email"
                          type="email"
                          autoComplete="username"
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          enterKeyHint="next"
                          placeholder="nama@perusahaan.com"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                          }}
                          aria-invalid={Boolean(fieldErrors.email)}
                          required
                        />
                        <FieldDescription>
                          Tagihan dan akses portal akan dikirim ke email ini.
                        </FieldDescription>
                        {fieldErrors.email && <FieldError>{fieldErrors.email}</FieldError>}
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="checkout-whatsapp" required>
                          Nomor WhatsApp
                        </FieldLabel>
                        <Input
                          ref={whatsappRef}
                          id="checkout-whatsapp"
                          name="whatsapp"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          autoCorrect="off"
                          spellCheck={false}
                          enterKeyHint="next"
                          placeholder="081234567890"
                          value={whatsapp}
                          onChange={(e) => {
                            setWhatsapp(e.target.value);
                            if (fieldErrors.whatsapp)
                              setFieldErrors((p) => ({ ...p, whatsapp: undefined }));
                          }}
                          aria-invalid={Boolean(fieldErrors.whatsapp)}
                          required
                        />
                        <FieldDescription>
                          Digunakan tim GiLabs untuk koordinasi &amp; pembaruan project Anda.
                        </FieldDescription>
                        {fieldErrors.whatsapp && <FieldError>{fieldErrors.whatsapp}</FieldError>}
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="checkout-password" required>
                          Kata Sandi
                        </FieldLabel>
                        <Input
                          ref={passwordRef}
                          id="checkout-password"
                          name="password"
                          type="password"
                          autoComplete="new-password"
                          minLength={10}
                          enterKeyHint="done"
                          placeholder="Minimal 10 karakter"
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                          }}
                          aria-invalid={Boolean(fieldErrors.password)}
                          required
                        />
                        <FieldDescription>Minimal 10 karakter.</FieldDescription>
                        {fieldErrors.password && <FieldError>{fieldErrors.password}</FieldError>}
                      </Field>
                    </FieldGroup>
                  )}
                </div>
              </div>

              {/* Kolom Kanan (5 cols): Ringkasan Pesanan Sticky */}
              <div className="lg:col-span-5 lg:sticky lg:top-8 space-y-4">
                <div className="threads-container-raised p-5 sm:p-6 space-y-5">
                  <h2 className="text-xs font-semibold tracking-tight text-foreground border-b border-border/60 pb-3">
                    Ringkasan
                  </h2>

                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>Paket {selectedPlan.name} ({selectedPlan.capacityLabel})</span>
                      <span className="font-medium text-foreground tabular-nums">
                        {formatIDR(selectedPlan.priceIDR)}
                      </span>
                    </div>

                    <p className="text-muted-foreground leading-relaxed">
                      {selectedPlan.description}
                    </p>

                    <ul className="space-y-1.5 pt-2 border-t border-border/60 text-muted-foreground">
                      {selectedPlan.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2">
                          <Check className="h-3.5 w-3.5 text-success shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex items-baseline justify-between pt-3 border-t border-border text-sm font-semibold text-foreground">
                      <span>Total bulanan</span>
                      <span className="text-lg font-semibold tabular-nums">
                        {formatIDR(selectedPlan.priceIDR)}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-background border border-border/60 flex items-start gap-2.5 text-xs text-muted-foreground">
                    <ShieldCheck className="h-4 w-4 text-foreground shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      Pembayaran otomatis via Xendit (Virtual Account, QRIS, Kartu Kredit, atau E-Wallet).
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-start gap-2.5 text-xs text-muted-foreground">
                      <input
                        id="checkout-terms"
                        name="terms_accepted"
                        type="checkbox"
                        checked={termsAccepted}
                        onChange={(e) => {
                          setTermsAccepted(e.target.checked);
                          if (fieldErrors.terms_accepted) {
                            setFieldErrors((p) => ({ ...p, terms_accepted: undefined }));
                          }
                        }}
                        aria-invalid={Boolean(fieldErrors.terms_accepted)}
                        aria-describedby={
                          fieldErrors.terms_accepted ? "checkout-terms-error" : undefined
                        }
                        className="mt-0.5 rounded border-border accent-primary cursor-pointer shrink-0"
                      />
                      <label htmlFor="checkout-terms" className="leading-relaxed cursor-pointer">
                        Saya menyetujui{" "}
                        <Link
                          href="/terms"
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-foreground underline underline-offset-4 hover:opacity-80 font-medium cursor-pointer"
                        >
                          Syarat &amp; Ketentuan
                        </Link>{" "}
                        dan{" "}
                        <Link
                          href="/privacy"
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-foreground underline underline-offset-4 hover:opacity-80 font-medium cursor-pointer"
                        >
                          Kebijakan Privasi
                        </Link>{" "}
                        layanan langganan GiLabs.
                      </label>
                    </div>
                    {fieldErrors.terms_accepted && (
                      <p id="checkout-terms-error" role="alert" className="text-xs text-destructive">
                        {fieldErrors.terms_accepted}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || !termsAccepted}
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-semibold text-xs tracking-tight transition-all hover:bg-primary-hover active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
                  >
                    {isSubmitting
                      ? "Memproses..."
                      : isAuthenticated
                      ? "Bayar Sekarang"
                      : "Lanjut Bayar"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </main>

      <footer className="relative z-10 py-6 px-6 max-w-5xl mx-auto w-full flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground border-t border-border/40">
        <span>GiLabs - PT Griya Innovations Labs • Pembayaran resmi via Xendit</span>
        <div className="flex items-center gap-5">
          <Link href="/terms" className="hover:text-foreground transition-colors cursor-pointer">
            Syarat &amp; Ketentuan
          </Link>
          <Link href="/privacy" className="hover:text-foreground transition-colors cursor-pointer">
            Kebijakan Privasi
          </Link>
        </div>
      </footer>
    </div>
  );
}
