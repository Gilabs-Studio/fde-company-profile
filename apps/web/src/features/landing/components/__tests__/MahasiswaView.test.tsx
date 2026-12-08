// @vitest-environment jsdom
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { formatIDR } from "@/shared/lib/format";
import { MahasiswaView } from "../MahasiswaView";
import { useMahasiswaPage } from "../../hooks/useMahasiswaPage";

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

function MahasiswaHarness({ isAuthenticated = false }: { isAuthenticated?: boolean }) {
  const state = useMahasiswaPage();
  return (
    <MahasiswaView
      state={state}
      isAuthenticated={isAuthenticated}
      user={isAuthenticated ? { name: "Naufal Pratama", email: "naufal@students.undip.ac.id" } : null}
    />
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

describe("MahasiswaView & useMahasiswaPage", () => {
  it("renders lean vertical layout with Gen-Z copy, semantic color highlights, zero tabs, zero sidebar, and zero portfolio", () => {
    const { container } = render(<MahasiswaHarness />);

    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toContain("Rp300 ribu, project langsung jadi.");
    expect(container.textContent).toContain("Tugas numpuk, project belum jadi, AI malah bikin tambah pusing?");
    expect(container.textContent).not.toContain("\u2014");

    // Semantic color highlight only (no serif italic, no tabs, no sidebar, no portfolio, no hero input)
    expect(h1.querySelectorAll("span.mahasiswa-text-highlight").length).toBe(1);
    expect(container.querySelector(".landing-serif-highlight")).toBeNull();
    expect(container.querySelector('[role="tablist"]')).toBeNull();
    expect(container.querySelector("aside")).toBeNull();
    expect(container.querySelector("#portofolio")).toBeNull();
    expect(container.querySelector("#mahasiswa-quick-idea")).toBeNull();
    expect(container.querySelector(".mahasiswa-ambient-bg")).not.toBeNull();

    const heroWaCta = screen.getByRole("link", { name: /^Chat WhatsApp$/i });
    expect(heroWaCta.getAttribute("href")).toContain("https://wa.me/");

    // Scope card & native FAQ present in vertical scroll
    expect(container.textContent).toContain("Termasuk di paket");
    expect(container.textContent).toContain("Batasan scope");
    expect(container.textContent).toContain("Bukan joki skripsi");

    const faqItems = container.querySelectorAll("#faq details.mahasiswa-faq-item");
    expect(faqItems.length).toBe(4);
    for (const detailsEl of Array.from(faqItems)) {
      const summary = detailsEl.querySelector("summary");
      expect(summary).not.toBeNull();
      expect(summary?.querySelector("h1, h2, h3, h4, h5, h6")).toBeNull();
    }
  });

  it("validates brief form, updates add-on estimate, focuses first error, and opens WhatsApp URL", () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<MahasiswaHarness />);

    expect(screen.getByTestId("mahasiswa-estimate-total").textContent).toBe(formatIDR(300_000));
    fireEvent.click(screen.getByRole("checkbox", { name: /Code Walkthrough 30 Menit/i }));
    expect(screen.getByTestId("mahasiswa-estimate-total").textContent).toBe(formatIDR(400_000));

    const submitButton = screen.getByRole("button", { name: /Kirim Brief ke WhatsApp/i });
    fireEvent.click(submitButton);

    const nameInput = screen.getByLabelText("Nama Lengkap");
    const campusInput = screen.getByLabelText("Asal Kampus / Prodi");
    const summaryInput = screen.getByLabelText(/Ide Web & Target Deadline/i);
    expect(document.activeElement).toBe(nameInput);
    expect(nameInput.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getAllByRole("alert").length).toBe(3);
    expect(openSpy).not.toHaveBeenCalled();

    fireEvent.change(nameInput, { target: { value: "Raka Mahendra" } });
    fireEvent.change(campusInput, { target: { value: "Informatika UGM" } });
    fireEvent.change(summaryInput, {
      target: { value: "Web peminjaman ruang lab dengan login admin dan mahasiswa." },
    });
    fireEvent.click(submitButton);

    expect(openSpy).toHaveBeenCalledTimes(1);
    const decoded = decodeURIComponent(String(openSpy.mock.calls[0]?.[0]));
    expect(decoded).toContain("Nama: Raka Mahendra");
    expect(decoded).toContain("Kampus / Prodi: Informatika UGM");
    expect(decoded).toContain(formatIDR(400_000));
  });
});
