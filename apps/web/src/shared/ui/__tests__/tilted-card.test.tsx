// @vitest-environment jsdom
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TiltedCard, TiltedCardLayer } from "../tilted-card";

afterEach(() => {
  cleanup();
});

describe("TiltedCard & TiltedCardLayer", () => {
  it("renders front content, depth layer CSS variable, and optional caption tooltip", () => {
    const { container } = render(
      <TiltedCard
        imageSrc="/images/showcase/crm-deal-pipeline.webp"
        altText="CRM preview"
        captionText="CRM & Deal Pipeline"
      >
        <TiltedCardLayer depth={32}>
          <span>Floating Badge</span>
        </TiltedCardLayer>
      </TiltedCard>
    );

    const img = screen.getByAltText("CRM preview");
    expect(img.getAttribute("src")).toBe("/images/showcase/crm-deal-pipeline.webp");
    expect(screen.getByText("Floating Badge")).toBeTruthy();
    expect(screen.getByText("CRM & Deal Pipeline")).toBeTruthy();

    const layer = container.querySelector(".tilted-card-layer") as HTMLElement | null;
    expect(layer).not.toBeNull();
    expect(layer?.style.getPropertyValue("--tc-depth")).toBe("32");
  });

  it("supports click and keyboard (Enter/Space) flipping when backContent is provided", () => {
    const onFlip = vi.fn();
    render(
      <TiltedCard
        altText="Flip card"
        captionText="Flip me"
        backContent={<p>Back side details</p>}
        onFlip={onFlip}
      >
        <p>Front side details</p>
      </TiltedCard>
    );

    const cardButton = screen.getByRole("button", { name: "Flip me" });
    expect(cardButton.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(cardButton);
    expect(cardButton.getAttribute("aria-pressed")).toBe("true");
    expect(onFlip).toHaveBeenLastCalledWith(true);

    fireEvent.keyDown(cardButton, { key: "Enter" });
    expect(cardButton.getAttribute("aria-pressed")).toBe("false");
    expect(onFlip).toHaveBeenLastCalledWith(false);

    fireEvent.keyDown(cardButton, { key: " " });
    expect(cardButton.getAttribute("aria-pressed")).toBe("true");
    expect(onFlip).toHaveBeenLastCalledWith(true);
  });

  it("keeps body visible immediately when prefers-reduced-motion is enabled", () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const { container } = render(
      <TiltedCard altText="Reduced motion card" intro={true}>
        <span>Content</span>
      </TiltedCard>
    );

    const body = container.querySelector(".tilted-card__body") as HTMLElement | null;
    expect(body).not.toBeNull();
    expect(body?.style.opacity).not.toBe("0");

    window.matchMedia = originalMatchMedia;
  });
});
