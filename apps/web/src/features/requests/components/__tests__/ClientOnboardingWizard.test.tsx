// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { ClientOnboardingWizard } from "../ClientOnboardingWizard";

describe("ClientOnboardingWizard", () => {
  it("renders 4 onboarding steps without outer container and cycles through screenshots", () => {
    const onCreateProject = vi.fn();
    render(<ClientOnboardingWizard onCreateProject={onCreateProject} />);

    // 4 step pills
    const step1 = screen.getByRole("button", { name: "01 · Buat Project" });
    const step2 = screen.getByRole("button", { name: "02 · Estimasi FDE" });
    const step3 = screen.getByRole("button", { name: "03 · Pantau Progres" });
    const step4 = screen.getByRole("button", { name: "04 · Terima Aplikasi" });

    expect(step1).toHaveAttribute("aria-current", "step");
    expect(step2).toBeInTheDocument();
    expect(step3).toBeInTheDocument();
    expect(step4).toBeInTheDocument();

    const img = screen.getByRole("img");
    expect(img).toHaveAttribute("width", "1280");
    expect(img).toHaveAttribute("height", "800");
    expect(img).toHaveAttribute("src", "/images/onboarding/step-1-create-project.webp");

    // Advance with Langkah Berikutnya
    fireEvent.click(screen.getByRole("button", { name: /Langkah Berikutnya/i }));
    expect(step2).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      "/images/onboarding/step-2-fde-estimate.webp"
    );

    // Jump directly to step 4
    fireEvent.click(step4);
    expect(step4).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      "/images/onboarding/step-4-delivery-assets.webp"
    );

    // Primary CTA fires callback
    fireEvent.click(screen.getByRole("button", { name: /Buat Project Pertama/i }));
    expect(onCreateProject).toHaveBeenCalledTimes(1);
  });
});
