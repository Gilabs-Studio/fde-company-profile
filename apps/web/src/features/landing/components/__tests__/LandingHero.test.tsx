// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { HeroCategoryPill } from "../HeroCategoryPill";
import { LandingView } from "../LandingView";
import type { LandingPlan } from "../../types/landing.types";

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

const MOCK_PLANS: LandingPlan[] = [
  {
    code: "starter",
    name: "Starter",
    priceIDR: 4500000,
    capacityLabel: "1 task aktif",
    targetCustomer: "Bisnis berkembang",
    positioning: "Untuk website dan internal tools ringan",
    description: "Paket dasar untuk website dan tools internal",
    features: ["1 task aktif paralel"],
    specs: [{ label: "Kapasitas", value: "1 task aktif paralel" }],
    scopeNote: "Website dan internal tools ringan",
    ctaLabel: "Pilih Starter",
    ctaHref: "/checkout?plan=starter",
  },
];

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(window.HTMLMediaElement.prototype, "play").mockImplementation(() => Promise.resolve());
  vi.spyOn(window.HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  cleanup();
});

describe("HeroCategoryPill & LandingView hero layout", () => {
  it("cycles Indonesian app categories inside the hero pill and supports click pause", () => {
    render(<HeroCategoryPill active={true} reducedMotion={false} />);

    expect(screen.getByText("Sistem ERP")).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(1999);
    });
    expect(screen.getByText("Sistem ERP")).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByText("Aplikasi CRM")).toBeTruthy();
    // Both exiting and entering full badge capsules coexist during the 500ms crossfade
    expect(document.querySelectorAll(".hero-pill-badge").length).toBe(2);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByText("Sistem Kasir POS")).toBeTruthy();

    const pillBtn = screen.getByRole("button");
    fireEvent.click(pillBtn);
    expect(pillBtn.getAttribute("aria-pressed")).toBe("true");

    act(() => {
      vi.advanceTimersByTime(5200);
    });
    expect(screen.getByText("Sistem Kasir POS")).toBeTruthy();
  });

  it("keeps static category when prefers-reduced-motion is enabled", () => {
    render(<HeroCategoryPill active={true} reducedMotion={true} />);
    expect(screen.getByText("Sistem ERP")).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(screen.getByText("Sistem ERP")).toBeTruthy();
  });

  it("renders centered hero title, 1 CTA button, 1 scroll description, and white showcase surface", () => {
    const { container } = render(
      <LandingView plans={MOCK_PLANS} isAuthenticated={false} user={null} />
    );

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Tim engineer yang turun langsung membangun sistem bisnis Anda",
      })
    ).toBeTruthy();

    // Navbar & footer use the dashboard GiLabs logo image (/logo-gilabs.png)
    const brandLogos = container.querySelectorAll('img.brand-logo[src="/logo-gilabs.png"]');
    expect(brandLogos.length).toBeGreaterThanOrEqual(2);

    // Navbar links are [Cara Kerja, Industri, Studi Kasus, Harga, Tentang Kami] pointing to dedicated routes
    const primaryNav = screen.getByRole("navigation", { name: "Navigasi Utama" });
    const navLinks = Array.from(primaryNav.querySelectorAll("a.landing-nav-link"));
    expect(navLinks.map((el) => [el.textContent?.trim(), el.getAttribute("href")])).toEqual([
      ["Cara Kerja", "/cara-kerja"],
      ["Industri", "/industry"],
      ["Studi Kasus", "/studi-kasus"],
      ["Harga", "/pricing"],
      ["Tentang Kami", "/about-us"],
      ["Masuk", "/login"],
    ]);

    // Unified Industry pill wraps both link and chevron; toggling opens the simplified 2-grid floating container
    const industryWrap = primaryNav.querySelector(".nav-industry-wrap");
    const industryPill = primaryNav.querySelector(".nav-industry-pill");
    const industryPopover = primaryNav.querySelector(".nav-industry-popover");
    expect(industryWrap).not.toBeNull();
    expect(industryPill?.querySelector('a[href="/industry"]')).not.toBeNull();
    expect(industryPill?.querySelector('button[aria-label="Buka daftar industri"]')).not.toBeNull();
    expect(industryPopover?.getAttribute("data-open")).toBe("false");

    const toggleIndustryBtn = screen.getByRole("button", { name: "Buka daftar industri" });
    fireEvent.click(toggleIndustryBtn);
    expect(industryPopover?.getAttribute("data-open")).toBe("true");
    expect(industryPopover?.querySelector(".nav-industry-left")?.textContent).toContain(
      "Software yang mengikuti alur kerja industri Anda."
    );
    const popoverIndustryLinks = Array.from(
      industryPopover?.querySelectorAll("a.nav-industry-link") ?? []
    );
    expect(popoverIndustryLinks.map((el) => el.getAttribute("href"))).toEqual([
      "/industry/fnb",
      "/industry/retail",
      "/industry/distribusi-logistik",
      "/industry/jasa-profesional",
      "/industry/manufaktur",
      "/industry/pendidikan-kesehatan",
      "/industry/properti-konstruksi",
    ]);

    const ctaLinks = screen.getAllByRole("link", { name: "Mulai berlangganan" });
    expect(ctaLinks.length).toBeGreaterThanOrEqual(2); // 1 in Hero, 1 in Closing CTA
    expect(
      ctaLinks.every(
        (el) =>
          el.classList.contains("landing-btn-curtain") &&
          el.querySelector(".landing-fill-ink") !== null
      )
    ).toBe(true);
    expect(screen.queryByRole("link", { name: /Lihat paket & kapasitas/i })).toBeNull();

    expect(
      screen.getByText(
        "Kami membawa tim engineer langsung ke sistem bisnis Anda, membangun dan merilis fitur di server serta data Anda sendiri. 100% kode milik Anda, tanpa biaya besar di awal."
      )
    ).toBeTruthy();
    expect(
      screen.queryByText(/Pilih kapasitas pengerjaan sesuai kebutuhan bisnis Anda/)
    ).toBeNull();
    expect(
      screen.queryByText(/Seluruh kode sumber, database, dan data 100% milik Anda/)
    ).toBeNull();

    const whiteShowcase = container.querySelector(".landing-surface-white");
    expect(whiteShowcase).not.toBeNull();
    expect(whiteShowcase?.querySelector("#demo")).not.toBeNull();

    // VibeCodingStatementSection, RequestShowcase, & HumanAiPhilosophySection render in order
    const vibeStatement = whiteShowcase?.querySelector("#vibe-statement");
    const demoSection = whiteShowcase?.querySelector("#demo");
    const humanAiSection = whiteShowcase?.querySelector("#human-ai-philosophy");
    expect(vibeStatement).not.toBeNull();
    expect(demoSection).not.toBeNull();
    expect(humanAiSection).not.toBeNull();
    expect(
      Boolean(
        vibeStatement &&
          demoSection &&
          (vibeStatement.compareDocumentPosition(demoSection) & Node.DOCUMENT_POSITION_FOLLOWING)
      )
    ).toBe(true);
    expect(
      Boolean(
        demoSection &&
          humanAiSection &&
          (demoSection.compareDocumentPosition(humanAiSection) & Node.DOCUMENT_POSITION_FOLLOWING)
      )
    ).toBe(true);
    expect(screen.getByText("80% Human Creativity")).toBeTruthy();
    expect(screen.getByText("20% Artificial Intelligence")).toBeTruthy();
    expect(
      screen.getByText(
        /Kami membangun website, internal tools, aplikasi custom, hingga ERP\. Setiap solusi dirancang dengan perhatian pada visual, pengalaman pengguna, dan detail\. AI mempercepat proses tanpa menggantikan taste dan engineering judgment\./
      )
    ).toBeTruthy();
    expect(vibeStatement?.textContent).toMatch(
      /AI app builder kini membuat aplikasi bisa langsung jadi\.\s+Namun, sistem bisnis/
    );
    const boldRevealWords = vibeStatement?.querySelectorAll("strong .vibe-statement-reveal-word");
    expect(boldRevealWords?.length).toBeGreaterThanOrEqual(16);

    // Hero renders instant frame-1 WebP poster image & video poster (not silk curtain)
    const heroPosterImg = container.querySelector(
      '.hero-video-zoom-wrap img[src="/images/hero-video-frame.webp"]'
    );
    const heroVideo = container.querySelector('.hero-video-zoom-wrap video');
    expect(heroPosterImg).not.toBeNull();
    expect(heroVideo?.getAttribute("poster")).toBe("/images/hero-video-frame.webp");

    // Triangle canvas sits directly in .hero-opening-shell (pinned at top: 0, never inside .showcase-pin-zone)
    const shell = container.querySelector(".hero-opening-shell");
    const pinZone = container.querySelector(".showcase-pin-zone");
    expect(shell?.firstElementChild?.classList.contains("triangle-ring-canvas")).toBe(true);
    expect(pinZone?.querySelector(".triangle-ring-canvas")).toBeNull();

    // Minimalist overlapping RequestShowcase renders left card (compose -> Gantt) and full 1600x900 right screenshot
    expect(screen.getByText("Sistem Kasir & Denah Outlet")).toBeTruthy();
    expect(container.querySelector(".showcase-thread-card")).not.toBeNull();
    const fullImg = container.querySelector(
      '.showcase-deliver-card img[src="/images/showcase/pos-floor-layout.webp"]'
    );
    expect(fullImg).not.toBeNull();
    expect(fullImg?.getAttribute("width")).toBe("1600");
    expect(fullImg?.getAttribute("height")).toBe("900");

    // Section #kemampuan uses seamless white surface, TiltedCard showcase, and Ontology accordion
    const kemampuanSection = container.querySelector("#kemampuan");
    expect(kemampuanSection?.classList.contains("landing-surface-white")).toBe(true);
    expect(screen.queryByText(/AI boleh bantu/i)).toBeNull();
    expect(screen.queryByText(/Bukan hasil AI generate yang asal jadi/i)).toBeNull();
    expect(
      screen.getByRole("heading", { level: 2, name: "Hasil Pekerjaan" })
    ).toBeTruthy();

    expect(kemampuanSection?.querySelectorAll(".work-orbit-item").length).toBe(3);
    expect(kemampuanSection?.querySelectorAll(".tilted-card__caption").length).toBe(0);
    const orbitVideos = kemampuanSection?.querySelectorAll<HTMLVideoElement>("video.work-orbit-video");
    expect(orbitVideos?.length).toBe(3);
    expect(Array.from(orbitVideos ?? []).map((video) => video.dataset.src)).toEqual([
      "https://media.gilabs.id/gilabs-media/fde-company-profile/custom-software.webm",
      "https://media.gilabs.id/gilabs-media/fde-company-profile/ai.webm",
      "https://media.gilabs.id/gilabs-media/fde-company-profile/website.webm",
    ]);
    expect(Array.from(orbitVideos ?? []).every((video) => video.muted && video.preload === "none")).toBe(true);
    expect(kemampuanSection?.querySelector('img[src="/images/showcase/work/ai.webp"]')).not.toBeNull();
    const orbitItems = kemampuanSection?.querySelectorAll(".work-orbit-item");
    expect(orbitItems?.[0]?.getAttribute("data-slot")).toBe("active");
    expect(orbitItems?.[1]?.getAttribute("data-slot")).toBe("next");
    expect(orbitItems?.[2]?.getAttribute("data-slot")).toBe("prev");

    const activeBadge = kemampuanSection?.querySelector(
      '.work-orbit-item[data-active="true"] .work-orbit-badge-title'
    );
    expect(activeBadge?.textContent?.trim()).toBe("Custom Software");
    const activeCta = kemampuanSection?.querySelector(
      '.work-orbit-item[data-active="true"] a.work-orbit-badge-cta[href="/cara-kerja"]'
    );
    expect(activeCta?.textContent?.trim()).toContain("Lihat cara kerja");
    expect(container.querySelectorAll('a[href="#alur"]').length).toBe(0);

    const customSoftBtn = screen.getByRole("button", { name: "Custom Software" });
    const aiBtn = screen.getByRole("button", { name: "AI & Automation" });
    const websiteBtn = screen.getByRole("button", { name: "Website & Digital Experience" });

    expect(customSoftBtn.getAttribute("aria-expanded")).toBe("true");
    expect(aiBtn.getAttribute("aria-expanded")).toBe("false");
    expect(websiteBtn.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(websiteBtn);
    expect(websiteBtn.getAttribute("aria-expanded")).toBe("true");
    expect(customSoftBtn.getAttribute("aria-expanded")).toBe("false");
    expect(orbitItems?.[2]?.getAttribute("data-slot")).toBe("active");
    expect(orbitItems?.[0]?.getAttribute("data-slot")).toBe("next");
    expect(orbitItems?.[1]?.getAttribute("data-slot")).toBe("prev");

    // Section #industri uses the same seamless white surface, links to /industry/<slug>,
    // crossfades on hover, and wraps images in .industry-showcase-parallax-stage
    const industriSection = container.querySelector("#industri");
    expect(industriSection).not.toBeNull();
    expect(industriSection?.classList.contains("landing-surface-white")).toBe(true);
    expect(industriSection?.getAttribute("data-light-section")).toBe("true");

    const fnbLink = industriSection?.querySelector('a.industry-showcase-name[href="/industry/fnb"]');
    const retailLink = industriSection?.querySelector('a.industry-showcase-name[href="/industry/retail"]');
    const manufakturLink = industriSection?.querySelector(
      'a.industry-showcase-name[href="/industry/manufaktur"]'
    );
    expect(fnbLink?.getAttribute("data-active")).toBe("true");
    expect(retailLink?.getAttribute("data-active")).toBe("false");

    const parallaxStage = industriSection?.querySelector(
      ".industry-showcase-card .industry-showcase-parallax-stage"
    );
    expect(parallaxStage).not.toBeNull();
    const previewCardLink = industriSection?.querySelector("a.industry-showcase-card");
    expect(previewCardLink?.getAttribute("href")).toBe("/industry/fnb");

    const industryImgs = parallaxStage?.querySelectorAll("img.industry-showcase-img");
    expect(industryImgs?.length).toBe(7);
    expect(industryImgs?.[0]?.getAttribute("data-state")).toBe("active");

    if (manufakturLink) {
      fireEvent.mouseEnter(manufakturLink);
    }
    expect(manufakturLink?.getAttribute("data-active")).toBe("true");
    expect(fnbLink?.getAttribute("data-active")).toBe("false");
    expect(previewCardLink?.getAttribute("href")).toBe("/industry/manufaktur");
    expect(industryImgs?.[4]?.getAttribute("data-state")).toBe("active");
    expect(industryImgs?.[0]?.getAttribute("data-state")).toBe("under");
  });
});
