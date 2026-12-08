"use client";

import * as React from "react";
import { mahasiswaBriefSchema } from "../schemas/mahasiswaBrief.schema";
import type {
  LandingHeaderSurface,
  MahasiswaAddonId,
  MahasiswaBriefFieldErrors,
  MahasiswaBriefFormValues,
  MahasiswaPageState,
} from "../types/landing.types";
import {
  buildMahasiswaWhatsappUrl,
  calculateMahasiswaEstimateIDR,
} from "../utils/mahasiswa.data";

const INITIAL_VALUES: MahasiswaBriefFormValues = {
  name: "",
  campus: "",
  projectType: "crud-web",
  summary: "",
  addons: [],
};

export function useMahasiswaPage(): MahasiswaPageState {
  const [headerSurface, setHeaderSurface] = React.useState<LandingHeaderSurface>("dark");
  const [values, setValues] = React.useState<MahasiswaBriefFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = React.useState<MahasiswaBriefFieldErrors>({});
  const [lastSubmittedUrl, setLastSubmittedUrl] = React.useState<string | null>(null);

  const nameRef = React.useRef<HTMLInputElement | null>(null);
  const campusRef = React.useRef<HTMLInputElement | null>(null);
  const summaryRef = React.useRef<HTMLTextAreaElement | null>(null);

  React.useEffect(() => {
    if (typeof document === "undefined") return;
    const syncTheme = () => {
      const theme = document.documentElement.dataset.theme;
      setHeaderSurface(theme === "light" ? "light" : "dark");
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  const totalEstimateIDR = React.useMemo(
    () => calculateMahasiswaEstimateIDR(values.addons),
    [values.addons]
  );

  const whatsappUrl = React.useMemo(() => buildMahasiswaWhatsappUrl(values), [values]);
  const quickWhatsappUrl = React.useMemo(() => buildMahasiswaWhatsappUrl(), []);

  const setField = React.useCallback(
    <K extends keyof MahasiswaBriefFormValues>(field: K, value: MahasiswaBriefFormValues[K]) => {
      setValues((prev) => ({ ...prev, [field]: value }));
      if (field === "name" || field === "campus" || field === "summary") {
        const errorKey: keyof MahasiswaBriefFieldErrors = field;
        setErrors((prev) => (prev[errorKey] ? { ...prev, [errorKey]: undefined } : prev));
      }
    },
    []
  );

  const toggleAddon = React.useCallback((addonId: MahasiswaAddonId) => {
    setValues((prev) => {
      const exists = prev.addons.includes(addonId);
      const nextAddons = exists
        ? prev.addons.filter((item) => item !== addonId)
        : [...prev.addons, addonId];
      return { ...prev, addons: nextAddons };
    });
  }, []);

  const validateField = React.useCallback(
    (field: keyof MahasiswaBriefFieldErrors) => {
      const parsed = mahasiswaBriefSchema.safeParse(values);
      if (parsed.success) {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
        return;
      }
      const match = parsed.error.issues.find((issue) => issue.path[0] === field);
      setErrors((prev) => ({ ...prev, [field]: match?.message }));
    },
    [values]
  );

  const handleSubmit = React.useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const parsed = mahasiswaBriefSchema.safeParse(values);
      if (!parsed.success) {
        const nextErrors: MahasiswaBriefFieldErrors = {};
        for (const issue of parsed.error.issues) {
          const key = issue.path[0] as keyof MahasiswaBriefFieldErrors;
          if ((key === "name" || key === "campus" || key === "summary") && !nextErrors[key]) {
            nextErrors[key] = issue.message;
          }
        }
        setErrors(nextErrors);

        if (nextErrors.name) {
          nameRef.current?.focus();
        } else if (nextErrors.campus) {
          campusRef.current?.focus();
        } else if (nextErrors.summary) {
          summaryRef.current?.focus();
        }
        return;
      }

      setErrors({});
      const url = buildMahasiswaWhatsappUrl(parsed.data);
      setLastSubmittedUrl(url);
      if (typeof window !== "undefined") {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    },
    [values]
  );

  return {
    headerSurface,
    values,
    errors,
    totalEstimateIDR,
    whatsappUrl,
    quickWhatsappUrl,
    lastSubmittedUrl,
    nameRef,
    campusRef,
    summaryRef,
    setField,
    toggleAddon,
    validateField,
    handleSubmit,
  };
}
