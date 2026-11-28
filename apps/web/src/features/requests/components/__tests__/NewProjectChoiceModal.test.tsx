// @vitest-environment jsdom
import * as React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { NewProjectChoiceModal } from "../NewProjectChoiceModal";

afterEach(() => {
  cleanup();
});

describe("NewProjectChoiceModal", () => {
  it("menampilkan 2 pilihan bahasa pemilik usaha, badge Disarankan pada project pertama, kuota sesi, dan tombol <= 2 kata", () => {
    const onChooseConsult = vi.fn();
    const onChooseSelf = vi.fn();

    render(
      <NewProjectChoiceModal
        isOpen={true}
        onClose={vi.fn()}
        onChooseConsult={onChooseConsult}
        onChooseSelfService={onChooseSelf}
        isFirstProject={true}
        quota={{ limit: 2, used: 1, available: 1, active_count: 1 }}
      />
    );

    expect(screen.getByText("Ceritakan masalahnya")).toBeTruthy();
    expect(screen.getByText("Disarankan")).toBeTruthy();
    expect(screen.getByText("Saya sudah tahu yang dibutuhkan")).toBeTruthy();
    expect(screen.getByText(/Sisa 1\/2 sesi bulan ini/i)).toBeTruthy();

    const consultBtn = screen.getByRole("button", { name: "Mulai Konsultasi" });
    const selfBtn = screen.getByRole("button", { name: "Buat Mandiri" });
    expect(consultBtn.textContent?.trim().split(/\s+/).length).toBeLessThanOrEqual(2);
    expect(selfBtn.textContent?.trim().split(/\s+/).length).toBeLessThanOrEqual(2);

    fireEvent.click(consultBtn);
    expect(onChooseConsult).toHaveBeenCalledTimes(1);

    fireEvent.click(selfBtn);
    expect(onChooseSelf).toHaveBeenCalledTimes(1);
  });

  it("menonaktifkan Mulai Konsultasi saat kuota sesi habis", () => {
    render(
      <NewProjectChoiceModal
        isOpen={true}
        onClose={vi.fn()}
        onChooseConsult={vi.fn()}
        onChooseSelfService={vi.fn()}
        isFirstProject={false}
        quota={{ limit: 1, used: 1, available: 0, active_count: 1 }}
      />
    );

    expect(screen.queryByText("Disarankan")).toBeNull();
    const consultBtn = screen.getByRole("button", { name: "Mulai Konsultasi" }) as HTMLButtonElement;
    expect(consultBtn.disabled).toBe(true);
    expect(screen.getByText(/Kuota sesi bulan ini habis/i)).toBeTruthy();
  });
});
