// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  LEAN_SEO_PAGES,
  LEAN_SEO_PLANS,
  type LeanSeoPageContent,
  type LeanSeoPageId,
} from "./seoLandingPages.data";

const PAGE_IDS: ReadonlyArray<LeanSeoPageId> = ["daas-indonesia", "fde-indonesia"];

const FORBIDDEN_DEV_JARGON =
  /\b(Next\.js|PostgreSQL|Postgres|RBAC|JWT|Docker|WebSocket|monorepo|Kubernetes|GraphQL|REST\s*API|CI\/CD|microservices|CRUD)\b/i;

const FORBIDDEN_AI_SLOP =
  /\b(game-changer|revolusioner|holistik|seamless|cutting-edge|era digital|mari kita bahas|bukan sekadar)\b/i;

function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) {
      collectStrings(item, out);
    }
  } else if (value && typeof value === "object") {
    for (const entry of Object.values(value as Record<string, unknown>)) {
      collectStrings(entry, out);
    }
  }
  return out;
}

function collectLinks(page: LeanSeoPageContent): string[] {
  const links: string[] = [
    page.path,
    page.hero.primaryCtaHref,
    page.hero.secondaryCtaHref,
    page.pricing.calculatorLink.href,
    page.pricing.pricingLink.href,
    page.pricing.relatedPageLink.href,
  ];
  for (const item of page.useCases.items) {
    if (item.proofHref) {
      links.push(item.proofHref);
    }
  }
  for (const proof of page.useCases.proofLinks) {
    links.push(proof.href);
  }
  return links;
}

describe("seoLandingPages data & SEO invariants", () => {
  it("enforces valid SEO metadata lengths without GiLabs suffix on both pages", () => {
    for (const id of PAGE_IDS) {
      const page = LEAN_SEO_PAGES[id];
      expect(page).toBeDefined();
      expect(page.path).toBe(`/${id}`);
      expect(page.meta.title.length).toBeLessThanOrEqual(60);
      expect(page.meta.title).not.toMatch(/\|\s*GiLabs/i);
      expect(page.meta.description.length).toBeGreaterThanOrEqual(110);
      expect(page.meta.description.length).toBeLessThanOrEqual(160);
    }
  });

  it("contains zero em-dashes, double-hyphens, dev jargon, AI buzzwords, or wrong B2B SLA", () => {
    for (const id of PAGE_IDS) {
      const page = LEAN_SEO_PAGES[id];
      const allText = collectStrings(page).join("\n");

      expect(allText).not.toContain("—");
      expect(allText).not.toContain(" -- ");
      expect(allText).not.toMatch(FORBIDDEN_DEV_JARGON);
      expect(allText).not.toMatch(FORBIDDEN_AI_SLOP);
      expect(allText).not.toMatch(/1-3 hari kerja/i);
      expect(allText).toMatch(/1-7 hari kerja/i);
    }
  });

  it("uses valid internal links starting with / and verified GiLabs pricing & FAQ counts", () => {
    expect(LEAN_SEO_PLANS.map((plan) => plan.priceIDR)).toEqual([
      4500000,
      8000000,
      14000000,
    ]);

    for (const id of PAGE_IDS) {
      const page = LEAN_SEO_PAGES[id];
      expect(page.faq.items.length).toBe(5);
      expect(page.pricing.plans.length).toBe(3);

      const links = collectLinks(page);
      for (const href of links) {
        expect(href.startsWith("/"), `Invalid internal link "${href}" on ${id}`).toBe(true);
      }
    }

    expect(LEAN_SEO_PAGES["daas-indonesia"].pricing.relatedPageLink.href).toBe(
      "/fde-indonesia"
    );
    expect(LEAN_SEO_PAGES["fde-indonesia"].pricing.relatedPageLink.href).toBe(
      "/daas-indonesia"
    );
  });
});
