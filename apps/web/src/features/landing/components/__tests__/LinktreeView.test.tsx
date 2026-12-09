// @vitest-environment jsdom
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LinktreeView } from "../LinktreeView";
import { useLinktreePage } from "../../hooks/useLinktreePage";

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

function LinktreeHarness() {
  const state = useLinktreePage();
  return <LinktreeView state={state} />;
}

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

describe("LinktreeView & useLinktreePage", () => {
  it("renders Linktree profile, /mahasiswa ambient aesthetic, and all required GiLabs links", () => {
    const { container } = render(<LinktreeHarness />);

    expect(container.querySelector(".mahasiswa-ambient-bg")).not.toBeNull();
    expect(container.querySelector(".threads-container-raised")).not.toBeNull();

    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toContain("@gilabs.id");
    expect(h1.querySelectorAll("span.mahasiswa-text-highlight").length).toBe(1);

    expect(container.textContent).toContain("FDE · DaaS · Custom Software");

    const allLinks = screen.getAllByRole("link");
    const hrefs = allLinks.map((el) => el.getAttribute("href"));

    expect(hrefs).toContain("https://growgi.gilabs.id/id");
    expect(hrefs).toContain("https://salesview.id/en");
    expect(hrefs).toContain("https://www.instagram.com/gilabs.id/");
    expect(hrefs).toContain("https://www.tiktok.com/@gilabs.id");
    expect(hrefs).toContain("https://www.linkedin.com/company/113306920/");
    expect(hrefs.some((href) => href?.startsWith("https://wa.me/6281367954062"))).toBe(true);
    expect(hrefs).toContain("/");

    expect(container.textContent).toContain("+62 813-6795-4062");
    expect(container.textContent).toContain("Rp98rb");
    expect(container.textContent).toContain("ERP");
    expect(container.textContent).toContain("POS, HRIS & Pembukuan");

    // Verify optimized logo and product OG/preview images are rendered
    const images = Array.from(container.querySelectorAll("img"));
    const srcs = images.map((img) => img.getAttribute("src"));
    expect(srcs).toContain("/images/linktree-logo.webp");
    expect(srcs).toContain("/images/linktree-growgi.webp");
    expect(srcs).toContain("/images/linktree-salesview.webp");
  });

  it("copies page URL and announces status when share button is clicked without navigator.share", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<LinktreeHarness />);

    const shareButton = screen.getByRole("button", { name: /Bagikan halaman ini/i });
    fireEvent.click(shareButton);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByRole("status").textContent).toContain("Tautan halaman disalin");
  });
});
