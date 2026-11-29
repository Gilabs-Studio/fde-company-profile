import * as React from "react";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";

export interface NotFoundStateProps {
  code?: string;
  title?: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  onRetry?: () => void;
}

export function NotFoundState({
  code = "404",
  title = "Halaman tidak ditemukan",
  description = "Tautan yang Anda buka mungkin sudah dipindahkan, dihapus, atau tidak dapat diakses dari akun ini.",
  backHref = "/dashboard",
  backLabel = "Back",
  onRetry,
}: NotFoundStateProps) {
  return (
    <main className="min-h-dvh bg-surface text-foreground flex items-center justify-center p-6">
      <div className="max-w-md w-full p-6 sm:p-8 text-center space-y-5">
        <div className="space-y-1.5">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-secondary text-muted-foreground text-xs font-mono font-medium">
            {code}
          </span>
          <h1 className="text-base sm:text-lg font-semibold text-foreground">{title}</h1>
          <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {onRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="min-h-[44px] sm:min-h-9 cursor-pointer"
            >
              Coba Lagi
            </Button>
          )}
          <Link
            href={backHref}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-xs font-semibold text-primary-foreground transition-colors cursor-pointer min-h-[44px] sm:min-h-9"
          >
            <span>{backLabel}</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
