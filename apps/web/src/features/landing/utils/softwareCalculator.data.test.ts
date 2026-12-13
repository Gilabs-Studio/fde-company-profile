import { describe, expect, it } from "vitest";
import { formatIDR } from "@/shared/lib/format";
import {
  CALCULATOR_WHATSAPP_NUMBER,
  DEFAULT_SOFTWARE_CALCULATOR_INPUT,
  GILABS_CALCULATOR_PLANS,
  SOFTWARE_ADDON_FLAG_OPTIONS,
  SOFTWARE_CALCULATOR_CONTENT,
  SOFTWARE_PROJECT_KIND_OPTIONS,
  buildCalculatorWhatsappUrl,
  calculateSoftwareCostComparison,
  clampModuleCount,
  type SoftwareCalculatorInput,
} from "./softwareCalculator.data";

describe("softwareCalculator.data", () => {
  it("clamps moduleCount cleanly within 3..20 and handles invalid numbers", () => {
    expect(clampModuleCount(1)).toBe(3);
    expect(clampModuleCount(-5)).toBe(3);
    expect(clampModuleCount(3)).toBe(3);
    expect(clampModuleCount(7.6)).toBe(8);
    expect(clampModuleCount(20)).toBe(20);
    expect(clampModuleCount(42)).toBe(20);
    expect(clampModuleCount(Number.NaN)).toBe(
      DEFAULT_SOFTWARE_CALCULATOR_INPUT.moduleCount
    );
    expect(clampModuleCount(Number.POSITIVE_INFINITY)).toBe(
      DEFAULT_SOFTWARE_CALCULATOR_INPUT.moduleCount
    );
  });

  it("recommends Starter, Growth, and Scale accurately across scope transitions", () => {
    const starterCase = calculateSoftwareCostComparison(
      DEFAULT_SOFTWARE_CALCULATOR_INPUT
    );
    expect(starterCase.recommendedPlanCode).toBe("starter");
    expect(starterCase.recommendedPlanCheckoutHref).toBe("/checkout?plan=starter");
    expect(starterCase.gilabsMonthlyIDR).toBe(4_500_000);

    const growthByModules = calculateSoftwareCostComparison({
      ...DEFAULT_SOFTWARE_CALCULATOR_INPUT,
      moduleCount: 7,
    });
    expect(growthByModules.recommendedPlanCode).toBe("growth");
    expect(growthByModules.recommendedPlanCheckoutHref).toBe(
      "/checkout?plan=growth"
    );
    expect(growthByModules.gilabsMonthlyIDR).toBe(8_000_000);

    const growthByErp = calculateSoftwareCostComparison({
      projectKind: "erp-pos",
      moduleCount: 5,
      durationMonths: 6,
      needsIntegrations: false,
      needsMultiBranch: false,
      needsPriorityFde: false,
    });
    expect(growthByErp.recommendedPlanCode).toBe("growth");

    const growthByBothAddons = calculateSoftwareCostComparison({
      projectKind: "web-portal",
      moduleCount: 4,
      durationMonths: 3,
      needsIntegrations: true,
      needsMultiBranch: true,
      needsPriorityFde: false,
    });
    expect(growthByBothAddons.recommendedPlanCode).toBe("growth");

    const scaleByPriority = calculateSoftwareCostComparison({
      ...DEFAULT_SOFTWARE_CALCULATOR_INPUT,
      needsPriorityFde: true,
    });
    expect(scaleByPriority.recommendedPlanCode).toBe("scale");
    expect(scaleByPriority.recommendedPlanCheckoutHref).toBe(
      "/checkout?plan=scale"
    );
    expect(scaleByPriority.gilabsMonthlyIDR).toBe(14_000_000);

    const scaleByHighModules = calculateSoftwareCostComparison({
      ...DEFAULT_SOFTWARE_CALCULATOR_INPUT,
      moduleCount: 13,
      needsIntegrations: false,
    });
    expect(scaleByHighModules.recommendedPlanCode).toBe("scale");

    const scaleByHeavyErp = calculateSoftwareCostComparison({
      projectKind: "erp-pos",
      moduleCount: 9,
      durationMonths: 6,
      needsIntegrations: false,
      needsMultiBranch: true,
      needsPriorityFde: false,
    });
    expect(scaleByHeavyErp.recommendedPlanCode).toBe("scale");
  });

  it("computes exact IDR totals for 3, 6, and 12 months without NaN", () => {
    const durations = [3, 6, 12] as const;

    for (const durationMonths of durations) {
      const starter = calculateSoftwareCostComparison({
        projectKind: "web-portal",
        moduleCount: 4,
        durationMonths,
        needsIntegrations: false,
        needsMultiBranch: false,
        needsPriorityFde: false,
      });
      expect(starter.gilabsMonthlyIDR).toBe(GILABS_CALCULATOR_PLANS.starter.monthlyIDR);
      expect(starter.gilabsTotalIDR).toBe(4_500_000 * durationMonths);
      expect(starter.inHouseMonthlyIDR).toBe(12_000_000);
      expect(starter.inHouseTotalIDR).toBe(12_000_000 * durationMonths);
      expect(Number.isFinite(starter.agencyFixedTotalIDR)).toBe(true);
      expect(Number.isNaN(starter.estimatedSavingsVsInHouseIDR)).toBe(false);
      expect(Number.isNaN(starter.estimatedSavingsVsAgencyIDR)).toBe(false);

      const growth = calculateSoftwareCostComparison({
        projectKind: "erp-pos",
        moduleCount: 8,
        durationMonths: durationMonths === 3 ? 6 : durationMonths,
        needsIntegrations: true,
        needsMultiBranch: true,
        needsPriorityFde: false,
      });
      expect(growth.gilabsMonthlyIDR).toBe(
        durationMonths === 12
          ? GILABS_CALCULATOR_PLANS.growth.monthlyIDR
          : GILABS_CALCULATOR_PLANS.growth.monthlyIDR
      );
      expect(growth.gilabsMonthlyIDR).toBe(8_000_000);
      expect(growth.gilabsTotalIDR).toBe(
        8_000_000 * (durationMonths === 3 ? 6 : durationMonths)
      );
      expect(growth.inHouseDeveloperCount).toBe(2);
      expect(growth.inHouseMonthlyIDR).toBe(24_000_000);
      expect(growth.inHouseTotalIDR).toBe(
        24_000_000 * (durationMonths === 3 ? 6 : durationMonths)
      );

      const scale = calculateSoftwareCostComparison({
        projectKind: "erp-pos",
        moduleCount: 14,
        durationMonths,
        needsIntegrations: true,
        needsMultiBranch: true,
        needsPriorityFde: true,
      });
      expect(scale.gilabsMonthlyIDR).toBe(14_000_000);
      expect(scale.gilabsTotalIDR).toBe(14_000_000 * durationMonths);
      expect(scale.inHouseMonthlyIDR).toBe(24_000_000);
      expect(scale.inHouseTotalIDR).toBe(24_000_000 * durationMonths);
    }
  });

  it("increases monthly cost and adds agency rush fee when timeline is compressed to 3 months", () => {
    const relaxed6m = calculateSoftwareCostComparison({
      ...DEFAULT_SOFTWARE_CALCULATOR_INPUT,
      moduleCount: 6,
      durationMonths: 6,
    });
    const compressed3m = calculateSoftwareCostComparison({
      ...DEFAULT_SOFTWARE_CALCULATOR_INPUT,
      moduleCount: 6,
      durationMonths: 3,
    });

    expect(relaxed6m.recommendedPlanCode).toBe("starter");
    expect(compressed3m.recommendedPlanCode).toBe("growth");
    expect(compressed3m.gilabsMonthlyIDR).toBeGreaterThan(
      relaxed6m.gilabsMonthlyIDR
    );
    expect(compressed3m.agencyInitialBuildIDR).toBeGreaterThan(
      relaxed6m.agencyInitialBuildIDR
    );

    const tenModules6m = calculateSoftwareCostComparison({
      ...DEFAULT_SOFTWARE_CALCULATOR_INPUT,
      moduleCount: 10,
      durationMonths: 6,
    });
    const tenModules3m = calculateSoftwareCostComparison({
      ...DEFAULT_SOFTWARE_CALCULATOR_INPUT,
      moduleCount: 10,
      durationMonths: 3,
    });
    expect(tenModules6m.recommendedPlanCode).toBe("growth");
    expect(tenModules3m.recommendedPlanCode).toBe("scale");
    expect(tenModules3m.gilabsMonthlyIDR).toBeGreaterThan(
      tenModules6m.gilabsMonthlyIDR
    );
  });

  it("reports honest savings including negative savings when a fixed one-off portal is cheaper over 12 months", () => {
    const tinyLongDuration = calculateSoftwareCostComparison({
      projectKind: "web-portal",
      moduleCount: 3,
      durationMonths: 12,
      needsIntegrations: false,
      needsMultiBranch: false,
      needsPriorityFde: false,
    });

    // Starter 12m = Rp54.000.000; Agency initial 18jt + 3*4.5jt = 31.5jt + 15% (4.725jt) = 36.225jt
    expect(tinyLongDuration.gilabsTotalIDR).toBe(54_000_000);
    expect(tinyLongDuration.agencyInitialBuildIDR).toBe(31_500_000);
    expect(tinyLongDuration.agencyMaintenanceIDR).toBe(4_725_000);
    expect(tinyLongDuration.agencyFixedTotalIDR).toBe(36_225_000);
    expect(tinyLongDuration.estimatedSavingsVsAgencyIDR).toBe(
      36_225_000 - 54_000_000
    );
    expect(tinyLongDuration.estimatedSavingsVsAgencyIDR).toBeLessThan(0);
    expect(tinyLongDuration.estimatedSavingsVsInHouseIDR).toBe(
      144_000_000 - 54_000_000
    );
  });

  it("builds a properly encoded WhatsApp URL with official number and selected scope", () => {
    const input: SoftwareCalculatorInput = {
      projectKind: "crm-field",
      moduleCount: 9,
      durationMonths: 6,
      needsIntegrations: true,
      needsMultiBranch: true,
      needsPriorityFde: false,
    };
    const comparison = calculateSoftwareCostComparison(input);
    const url = buildCalculatorWhatsappUrl(input, comparison);

    expect(url.startsWith(`https://wa.me/${CALCULATOR_WHATSAPP_NUMBER}?text=`)).toBe(
      true
    );

    const decoded = decodeURIComponent(url);
    expect(decoded).toContain("CRM & Tim Lapangan");
    expect(decoded).toContain("9 modul");
    expect(decoded).toContain("6 bulan");
    expect(decoded).toContain("Growth");
    expect(decoded).toContain(formatIDR(8_000_000));
    expect(decoded).toContain(formatIDR(48_000_000));
  });

  it("enforces SEO metadata lengths and copy hygiene invariants", () => {
    expect(SOFTWARE_CALCULATOR_CONTENT.meta.title.length).toBeLessThanOrEqual(60);
    expect(SOFTWARE_CALCULATOR_CONTENT.meta.title).not.toMatch(/\|\s*GiLabs/i);
    expect(SOFTWARE_CALCULATOR_CONTENT.meta.description.length).toBeGreaterThanOrEqual(
      110
    );
    expect(SOFTWARE_CALCULATOR_CONTENT.meta.description.length).toBeLessThanOrEqual(
      160
    );
    expect(SOFTWARE_CALCULATOR_CONTENT.faqItems.length).toBe(5);

    const sampleComparison = calculateSoftwareCostComparison(
      DEFAULT_SOFTWARE_CALCULATOR_INPUT
    );
    const allStrings: string[] = [
      SOFTWARE_CALCULATOR_CONTENT.meta.title,
      SOFTWARE_CALCULATOR_CONTENT.meta.description,
      SOFTWARE_CALCULATOR_CONTENT.hero.headlineLead,
      SOFTWARE_CALCULATOR_CONTENT.hero.headlineHighlight,
      SOFTWARE_CALCULATOR_CONTENT.hero.description,
      SOFTWARE_CALCULATOR_CONTENT.hero.scrollCtaLabel,
      SOFTWARE_CALCULATOR_CONTENT.assumptionsHeadingLead,
      SOFTWARE_CALCULATOR_CONTENT.assumptionsHeadingHighlight,
      ...SOFTWARE_CALCULATOR_CONTENT.assumptions,
      SOFTWARE_CALCULATOR_CONTENT.faqHeadingLead,
      SOFTWARE_CALCULATOR_CONTENT.faqHeadingHighlight,
      ...SOFTWARE_CALCULATOR_CONTENT.faqItems.flatMap((item) => [
        item.question,
        item.answer,
      ]),
      ...SOFTWARE_PROJECT_KIND_OPTIONS.flatMap((opt) => [
        opt.label,
        opt.description,
      ]),
      ...SOFTWARE_ADDON_FLAG_OPTIONS.flatMap((opt) => [
        opt.label,
        opt.description,
      ]),
      sampleComparison.recommendedPlanReason,
      sampleComparison.gilabsBreakdown,
      sampleComparison.inHouseBreakdown,
      sampleComparison.agencyBreakdown,
    ];

    const forbiddenJargon =
      /\b(?:Next\.js|PostgreSQL|RBAC|JWT|Docker|WebSocket|monorepo|game-changer|revolusioner|holistik|seamless|cutting-edge|era digital)\b/i;

    for (const text of allStrings) {
      expect(text).not.toContain("\u2014");
      expect(text).not.toContain(" -- ");
      expect(text).not.toMatch(forbiddenJargon);
    }
  });
});
