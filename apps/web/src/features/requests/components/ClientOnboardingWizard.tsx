import * as React from "react";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/shared/lib/cn";
import { ProgressiveImage, prefetchProgressiveImages } from "@/shared/ui/progressive-image";

export interface ClientOnboardingWizardProps {
  onCreateProject: () => void;
}

interface OnboardingStep {
  id: string;
  shortLabel: string;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
}

const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: "create-project",
    shortLabel: "01 · Buat Project",
    title: "Kirim ide aplikasi atau kebutuhan usaha Anda",
    description:
      "Pilih jenis aplikasi, tentukan gaya tampilan visual, lalu tuliskan gambaran alur kerja yang diinginkan atau mulai dengan sesi diskusi fitur bersama tim developer.",
    imageSrc: "/images/onboarding/step-1-create-project.webp",
    imageAlt: "Tampilan formulir pembuatan project baru beserta pratinjau gaya visual di portal GiLabs",
  },
  {
    id: "fde-estimate",
    shortLabel: "02 · Estimasi FDE",
    title: "Tim engineer meninjau dan memetakan estimasi pengerjaan",
    description:
      "Forward Deployed Engineer memeriksa kebutuhan Anda, menyusun rincian tahapan fitur, dan mengonfirmasi perkiraan waktu pengerjaan sesuai kapasitas paket aktif.",
    imageSrc: "/images/onboarding/step-2-fde-estimate.webp",
    imageAlt: "Tampilan daftar antrean prioritas project beserta estimasi pengerjaan dari tim engineer",
  },
  {
    id: "workspace-timeline",
    shortLabel: "03 · Pantau Progres",
    title: "Ikuti perkembangan fitur dan diskusi di Workspace",
    description:
      "Ubah urutan prioritas kapan saja, pantau jadwal setiap fitur melalui menu Timeline, dan berdiskusi langsung dengan tim pengerjaan di ruang Workspace.",
    imageSrc: "/images/onboarding/step-3-workspace-timeline.webp",
    imageAlt: "Tampilan ruang kerja Workspace dengan daftar fitur dan diskusi antara klien dan engineer",
  },
  {
    id: "delivery-assets",
    shortLabel: "04 · Terima Aplikasi",
    title: "Tinjau hasil fitur hingga source code siap diunduh",
    description:
      "Periksa bukti tampilan fitur yang telah selesai dikerjakan, berikan konfirmasi review, dan unduh arsip source code lengkap pada menu Asset.",
    imageSrc: "/images/onboarding/step-4-delivery-assets.webp",
    imageAlt: "Tampilan menu Asset berisi file bukti fitur selesai dan arsip source code aplikasi",
  },
];

export function ClientOnboardingWizard({ onCreateProject }: ClientOnboardingWizardProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const currentStep = ONBOARDING_STEPS[activeIndex] ?? ONBOARDING_STEPS[0];
  const isFirst = activeIndex === 0;
  const isLast = activeIndex === ONBOARDING_STEPS.length - 1;

  React.useEffect(() => {
    return prefetchProgressiveImages(ONBOARDING_STEPS.slice(1).map((step) => step.imageSrc));
  }, []);

  return (
    <section
      aria-label="Panduan mulai menggunakan portal GiLabs"
      className="w-full max-w-2xl mx-auto py-4 sm:py-8 space-y-6"
    >
      <h1 className="sr-only">Panduan Penggunaan Portal GiLabs</h1>

      <nav aria-label="Tahapan penggunaan aplikasi">
        <ol className="flex flex-wrap items-center gap-2">
          {ONBOARDING_STEPS.map((step, idx) => {
            const isActive = idx === activeIndex;
            return (
              <li key={step.id}>
                <button
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-current={isActive ? "step" : undefined}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer min-h-11 sm:min-h-9",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground hover:text-foreground hover:bg-secondary-hover"
                  )}
                >
                  {step.shortLabel}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="overflow-hidden rounded-2xl border border-border/60 bg-surface-sunken aspect-video">
        <ProgressiveImage
          src={currentStep.imageSrc}
          alt={currentStep.imageAlt}
          width={1280}
          height={800}
          fetchPriority={activeIndex === 0 ? "high" : undefined}
          decoding="async"
          wrapperClassName="w-full h-full"
          className="w-full h-full object-cover object-top"
        />
      </div>

      <div className="space-y-1.5">
        <h2 className="text-base sm:text-lg font-semibold tracking-tight text-foreground">
          {currentStep.title}
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          {currentStep.description}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isFirst}
            onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
            className="min-h-11 sm:min-h-9"
          >
            <ArrowLeft className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
            <span>Sebelumnya</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isLast}
            onClick={() =>
              setActiveIndex((prev) => Math.min(ONBOARDING_STEPS.length - 1, prev + 1))
            }
            className="min-h-11 sm:min-h-9"
          >
            <span>Langkah Berikutnya</span>
            <ArrowRight className="h-3.5 w-3.5 ml-1" aria-hidden="true" />
          </Button>
        </div>

        <Button
          type="button"
          variant="default"
          size="sm"
          onClick={onCreateProject}
          className="min-h-11 sm:min-h-9"
        >
          <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
          <span>Buat Project Pertama</span>
        </Button>
      </div>
    </section>
  );
}
