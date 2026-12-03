// @vitest-environment jsdom
import * as React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { NewProjectChoiceModal } from "../NewProjectChoiceModal";

afterEach(() => {
  cleanup();
});

describe("NewProjectChoiceModal", () => {
  it("menampilkan 2 pilihan jalur project dan badge Disarankan pada project pertama", () => {
    const onChooseConsult = vi.fn();
    const onChooseSelf = vi.fn();

    render(
      <NewProjectChoiceModal
        isOpen={true}
        onClose={vi.fn()}
        onChooseConsult={onChooseConsult}
        onChooseSelfService={onChooseSelf}
        isFirstProject={true}
      />
    );

    expect(screen.getByText("Ceritakan masalahnya")).toBeTruthy();
    expect(screen.getByText("Disarankan")).toBeTruthy();
    expect(screen.getByText("Saya sudah tahu yang dibutuhkan")).toBeTruthy();
    expect(screen.queryByText(/kuota/i)).toBeNull();

    const consultBtn = screen.getByRole("button", { name: /Ceritakan masalahnya/i });
    const selfBtn = screen.getByRole("button", { name: /Saya sudah tahu yang dibutuhkan/i });

    fireEvent.click(consultBtn);
    expect(onChooseConsult).toHaveBeenCalledTimes(1);

    fireEvent.click(selfBtn);
    expect(onChooseSelf).toHaveBeenCalledTimes(1);
  });

  it("tidak menampilkan badge Disarankan jika bukan project pertama", () => {
    render(
      <NewProjectChoiceModal
        isOpen={true}
        onClose={vi.fn()}
        onChooseConsult={vi.fn()}
        onChooseSelfService={vi.fn()}
        isFirstProject={false}
      />
    );

    expect(screen.queryByText("Disarankan")).toBeNull();
    const consultBtn = screen.getByRole("button", { name: /Ceritakan masalahnya/i }) as HTMLButtonElement;
    expect(consultBtn.disabled).toBe(false);
  });
});
