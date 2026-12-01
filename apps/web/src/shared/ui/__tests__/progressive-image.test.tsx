// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { ProgressiveImage } from "../progressive-image";
import { STATIC_IMAGE_LQIP } from "@/shared/lib/imagePlaceholders";

describe("ProgressiveImage", () => {
  it("excludes hero background image from static LQIP map", () => {
    expect(STATIC_IMAGE_LQIP["/images/hero-video-frame1.webp"]).toBeUndefined();
    expect(STATIC_IMAGE_LQIP["/images/onboarding/step-1-create-project.webp"]).toMatch(
      /^data:image\/webp;base64,/
    );
  });

  it("renders tiny inline LQIP immediately and transitions full image on load", () => {
    const { container } = render(
      <ProgressiveImage
        src="/images/showcase/pos-floor-layout.webp"
        alt="POS Layout"
        width={1600}
        height={900}
      />
    );

    const mainImg = screen.getByRole("img", { name: "POS Layout" });
    const lqipImg = container.querySelector(".progressive-img-lqip");

    expect(lqipImg).not.toBeNull();
    expect(lqipImg?.getAttribute("src")).toMatch(/^data:image\/webp;base64,/);
    expect(lqipImg?.getAttribute("aria-hidden")).toBe("true");
    expect(mainImg).toHaveAttribute("data-loaded", "false");

    fireEvent.load(mainImg);
    expect(mainImg).toHaveAttribute("data-loaded", "true");
    expect(lqipImg).toHaveAttribute("data-loaded", "true");
  });

  it("swaps immediately without blur when switching back to a previously loaded photo", () => {
    const { rerender } = render(
      <ProgressiveImage
        src="/images/onboarding/step-1-create-project.webp"
        alt="Step 1"
        width={1280}
        height={800}
      />
    );

    const step1Img = screen.getByRole("img", { name: "Step 1" });
    fireEvent.load(step1Img);
    expect(step1Img).toHaveAttribute("data-loaded", "true");

    // Switch to an uncached step 2 -> shows step 2 LQIP while loading
    rerender(
      <ProgressiveImage
        src="/images/onboarding/step-2-fde-estimate.webp"
        alt="Step 2"
        width={1280}
        height={800}
      />
    );
    const step2Img = screen.getByRole("img", { name: "Step 2" });
    expect(step2Img).toHaveAttribute("data-loaded", "false");

    // Switch back to already-loaded step 1 -> instant (data-loaded="true" immediately)
    rerender(
      <ProgressiveImage
        src="/images/onboarding/step-1-create-project.webp"
        alt="Step 1"
        width={1280}
        height={800}
      />
    );
    expect(screen.getByRole("img", { name: "Step 1" })).toHaveAttribute("data-loaded", "true");
  });

  it("renders shimmer placeholder for dynamic URLs without static LQIP", () => {
    const { container } = render(
      <ProgressiveImage src="/api/v1/assets/asset-123/content" alt="Lampiran Dinamis" />
    );

    const mainImg = screen.getByRole("img", { name: "Lampiran Dinamis" });
    const shimmer = container.querySelector(".progressive-img-shimmer");

    expect(shimmer).not.toBeNull();
    expect(shimmer).toHaveAttribute("data-loaded", "false");

    fireEvent.load(mainImg);
    expect(shimmer).toHaveAttribute("data-loaded", "true");
    expect(mainImg).toHaveAttribute("data-loaded", "true");
  });
});
