// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { prepareClientReferenceFile } from "../mediaCompression";

describe("prepareClientReferenceFile", () => {
  it("menerima berkas PDF asli berdasarkan magic bytes tanpa kompresi gambar", async () => {
    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]); // %PDF-1.4
    const pdfFile = new File([pdfBytes], "estimasi-kerugian.pdf", { type: "application/pdf" });

    const res = await prepareClientReferenceFile(pdfFile);
    expect(res.file).toBe(pdfFile);
    expect(res.originalBytes).toBe(pdfBytes.byteLength);
  });

  it("menolak berkas non-gambar dan non-PDF dengan pesan yang jelas", async () => {
    const fakeBytes = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]); // MZ header
    const fakeFile = new File([fakeBytes], "palsu.pdf", { type: "application/pdf" });

    await expect(prepareClientReferenceFile(fakeFile)).rejects.toThrow(
      /Format berkas tidak valid\. Gunakan file PNG, JPG, WebP, atau PDF asli\./
    );
  });

  it("menolak ekstensi berbahaya seperti SVG", async () => {
    const svgFile = new File(["<svg></svg>"], "icon.svg", { type: "image/svg+xml" });

    await expect(prepareClientReferenceFile(svgFile)).rejects.toThrow(/Format file tidak aman/);
  });
});
