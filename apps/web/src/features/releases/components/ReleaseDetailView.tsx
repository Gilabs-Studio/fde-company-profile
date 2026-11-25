import * as React from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import type { Release } from "../types/releases.types";

export interface ReleaseDetailViewProps {
  release: Release;
  onBack: () => void;
}

export function ReleaseDetailView({ release, onBack }: ReleaseDetailViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onBack} aria-label="Kembali">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-lg font-bold text-foreground tracking-tight">{release.title}</h1>
          <p className="text-xs text-muted-foreground">
            Periode: {release.period_start} – {release.period_end}
          </p>
        </div>
      </div>

      {release.summary && (
        <div className="p-4 rounded-xl bg-card space-y-1">
          <h3 className="text-xs font-semibold text-foreground">Ringkasan Rilis</h3>
          <p className="text-xs text-muted-foreground leading-relaxed">{release.summary}</p>
        </div>
      )}

      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-foreground">Deliverables</h3>
        {(!release.items || release.items.length === 0) ? (
          <div className="p-4 rounded-xl bg-card text-xs text-muted-foreground text-center">
            Tidak ada item rilis terlampir.
          </div>
        ) : (
          release.items.map((item) => (
            <div key={item.id} className="p-3.5 rounded-xl bg-card flex items-center justify-between">
              <div>
                <h4 className="text-xs font-semibold text-foreground">{item.title_snapshot}</h4>
                {item.note && <p className="text-xs text-muted-foreground mt-0.5">{item.note}</p>}
              </div>
              <span className="text-xs font-mono text-muted-foreground uppercase">{item.kind}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
