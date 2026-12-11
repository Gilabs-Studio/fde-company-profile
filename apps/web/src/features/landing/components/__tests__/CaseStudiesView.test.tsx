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
import type { CaseStudySlug } from "../../types/landing.types";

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
      relatedStudies={relatedStudies}
      state={state}
      isAuthenticated={false}
      user={null}
    />
  );
}

describe("CaseStudiesView & CaseStudyDetailView", () => {
  it("renders all 6 case studies with transparent real vs reference labels and filters by category", () => {
    render(<CaseStudiesHarness />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Sistem bisnis yang kami bangun untuk operasional nyata",
      })
    ).toBeTruthy();

    expect(screen.getAllByText("Implementasi Nyata").length).toBe(4);
    expect(screen.getAllByText("Skenario Referensi").length).toBe(2);

    for (const study of CASE_STUDIES) {
      expect(screen.getByText(study.title)).toBeTruthy();
    }

    const erpFilterBtn = screen.getByRole("button", { name: "ERP & Inventori" });
    fireEvent.click(erpFilterBtn);

    expect(erpFilterBtn.getAttribute("aria-pressed")).toBe("true");
    expect(
      screen.getByText("SalesView: Platform ERP, POS, CRM, dan Keuangan Multi-Gudang")
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Konsolidasi ERP Multi-Gudang, Tim Sales Lapangan, dan Purchasing Distributor"
      )
    ).toBeTruthy();
    expect(
      screen.queryByText(
        "Sitama: Platform Manajemen Magang Dual-Role Politeknik Negeri Semarang"
      )
    ).toBeNull();
  });

  it("omits reference disclaimer for real case studies and switches screenshot gallery", () => {
    render(<CaseStudyDetailHarness slug="salesview-erp-distributor-pos-crm" />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "SalesView: Platform ERP, POS, CRM, dan Keuangan Multi-Gudang",
      })
    ).toBeTruthy();

    expect(
      screen.queryByRole("note", { name: "Catatan Skenario Referensi" })
    ).toBeNull();

    expect(screen.getByText("1 / 5")).toBeTruthy();
    const secondThumb = screen.getByRole("button", {
      name: /Tampilkan gambar 2:/,
    });
    fireEvent.click(secondThumb);
    expect(secondThumb.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("2 / 5")).toBeTruthy();
  });

  it("renders transparent disclaimer note for reference scenarios", () => {
    render(<CaseStudyDetailHarness slug="erp-distribusi-multi-gudang-referensi" />);

    const note = screen.getByRole("note", { name: "Catatan Skenario Referensi" });
    expect(note.textContent).toContain("Nama entitas dan skenario operasional bersifat fiktif");
  });
});
