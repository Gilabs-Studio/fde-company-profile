"use client";

import * as React from "react";
import type { CaseStudyDetailPageState, CaseStudySlug } from "../types/landing.types";

export function useCaseStudyDetailPage(
  slug: CaseStudySlug
): CaseStudyDetailPageState {
  const [activeImageIndex, setActiveImageIndex] = React.useState(0);
  const [openFaqIndex, setOpenFaqIndex] = React.useState<number | null>(0);

  React.useEffect(() => {
    setActiveImageIndex(0);
    setOpenFaqIndex(0);
  }, [slug]);

  const selectImage = React.useCallback((index: number) => {
    setActiveImageIndex(index);
  }, []);

  const toggleFaq = React.useCallback((index: number) => {
    setOpenFaqIndex((prev) => (prev === index ? null : index));
  }, []);

  return {
    headerSurface: "hero",
    activeImageIndex,
    selectImage,
    openFaqIndex,
    toggleFaq,
  };
}
