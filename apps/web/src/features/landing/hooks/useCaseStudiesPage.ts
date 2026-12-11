"use client";

import * as React from "react";
import type {
  CaseStudiesPageState,
  CaseStudyCategory,
} from "../types/landing.types";
import { CASE_STUDIES } from "../utils/caseStudies.data";

export function useCaseStudiesPage(): CaseStudiesPageState {
  const [selectedCategory, setSelectedCategory] =
    React.useState<CaseStudyCategory>("all");
  const [openFaqIndex, setOpenFaqIndex] = React.useState<number | null>(0);

  const filteredStudies = React.useMemo(() => {
    if (selectedCategory === "all") {
      return CASE_STUDIES;
    }
    return CASE_STUDIES.filter((study) => study.category === selectedCategory);
  }, [selectedCategory]);

  const toggleFaq = React.useCallback((index: number) => {
    setOpenFaqIndex((prev) => (prev === index ? null : index));
  }, []);

  return {
    headerSurface: "hero",
    selectedCategory,
    setSelectedCategory,
    filteredStudies,
    openFaqIndex,
    toggleFaq,
  };
}
