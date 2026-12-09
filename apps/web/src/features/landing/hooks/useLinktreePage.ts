"use client";

import * as React from "react";
import type { LinktreePageState } from "../types/landing.types";

/**
 * Manages share/copy-link interaction and accessible live status feedback for `/linktree`.
 */
export function useLinktreePage(): LinktreePageState {
  const [copied, setCopied] = React.useState(false);
  const [shareStatusText, setShareStatusText] = React.useState("");
  const resetTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const markCopied = React.useCallback((message: string) => {
    setCopied(true);
    setShareStatusText(message);
    if (typeof window !== "undefined") {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        setShareStatusText("");
      }, 2500);
    }
  }, []);

  const handleShare = React.useCallback(async () => {
    if (typeof window === "undefined") return;
    const shareUrl = window.location.href;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "GiLabs (@gilabs.id)",
          text: "FDE, DaaS, Custom Software, GrowGi & SalesView ERP",
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        markCopied("Tautan halaman disalin ke clipboard.");
        return;
      } catch {
        // Fallback below
      }
    }

    markCopied("Salin URL dari address bar browser untuk membagikan halaman ini.");
  }, [markCopied]);

  return {
    copied,
    shareStatusText,
    handleShare,
  };
}
