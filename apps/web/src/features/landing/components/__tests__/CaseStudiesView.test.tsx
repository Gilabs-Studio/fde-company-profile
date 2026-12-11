// @vitest-environment jsdom
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CaseStudiesView } from "../CaseStudiesView";
import { CaseStudyDetailView } from "../CaseStudyDetailView";
import { useCaseStudiesPage } from "../../hooks/useCaseStudiesPage";
import { useCaseStudyDetailPage } from "../../hooks/useCaseStudyDetailPage";
import {
  CASE_STUDIES,
  getCaseStudyBySlug,
  getRelatedCaseStudies,
} from "../../utils/caseStudies.data";
import type { CaseStudySlug, CaseStudyStory } from "../../types/landing.types";

vi.mock("@/i18n/routing", () => ({
  Link: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

afterEach(() => {
  cleanup();
});

const DUMMY_STORY: CaseStudyStory = {
  blocks: [
    { type: "h2", text: "Situasi awal", id: "situasi-awal" },
    {
      type: "p",
      text: "Cerita operasional pembuka untuk menguji rendering artikel studi kasus panjang.",
    },
  ],
  wordCount: 1300,
  readingMinutes: 7,
};

function CaseStudiesHarness() {
  const state = useCaseStudiesPage();
  return <CaseStudiesView state={state} isAuthenticated={false} user={null} />;
}

function CaseStudyDetailHarness({ slug }: { slug: CaseStudySlug }) {
  const study = getCaseStudyBySlug(slug);
  const relatedStudies = getRelatedCaseStudies(slug, 3);
  const state = useCaseStudyDetailPage(slug);
  return (
    <CaseStudyDetailView
      study={study}
      story={DUMMY_STORY}
      relatedStudies={relatedStudies}
      state={state}
      isAuthenticated={false}
      user={null}
    />
  );
}

describe("CaseStudiesView & CaseStudyDetailView", () => {
  it("renders all 9 case studies with transparent real vs reference labels and filters by category", () => {
    render(<CaseStudiesHarness />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Dari masalah operasional ke software yang dipakai tim",
      })
    ).toBeTruthy();

    expect(screen.getAllByText("Implementasi Nyata").length).toBe(4);
    expect(screen.getAllByText("Skenario Referensi").length).toBe(5);

    for (const study of CASE_STUDIES) {
      expect(screen.getByText(study.title)).toBeTruthy();
    }

    const erpFilterBtn = screen.getByRole("button", { name: "ERP & Inventori" });
    fireEvent.click(erpFilterBtn);

    expect(erpFilterBtn.getAttribute("aria-pressed")).toBe("true");
    expect(
      screen.getByText("SalesView: Aplikasi Gudang, Kasir, dan Keuangan")
    ).toBeTruthy();
    expect(
      screen.getByText("Aplikasi Pesanan Sales dan Penagihan Piutang")
    ).toBeTruthy();
    expect(
      screen.queryByText("Sitama: Logbook dan Bimbingan Magang Mahasiswa")
    ).toBeNull();
  });

  it("omits reference disclaimer for real case studies, renders markdown story with outline link, and switches gallery", () => {
    render(<CaseStudyDetailHarness slug="salesview-erp-distributor-pos-crm" />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "SalesView: Aplikasi Gudang, Kasir, dan Keuangan",
      })
    ).toBeTruthy();

    expect(
      screen.queryByRole("note", { name: "Catatan Skenario Referensi" })
    ).toBeNull();

    expect(
      screen.getByRole("heading", { level: 2, name: "Situasi awal" })
    ).toBeTruthy();
    const outlineLink = screen.getByRole("link", { name: "Situasi awal" });
    expect(outlineLink.getAttribute("href")).toBe("#situasi-awal");

    expect(screen.getByText("1 / 5")).toBeTruthy();
    const secondThumb = screen.getByRole("button", {
      name: /Tampilkan gambar 2:/,
    });
    fireEvent.click(secondThumb);
    expect(secondThumb.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("2 / 5")).toBeTruthy();
  });

  it("renders transparent disclaimer note for reference scenarios", () => {
    render(
      <CaseStudyDetailHarness slug="sistem-sales-order-dan-penagihan-distributor" />
    );

    const note = screen.getByRole("note", { name: "Catatan Skenario Referensi" });
    expect(note.textContent).toContain("Nama usaha bersifat fiktif");
  });
});
