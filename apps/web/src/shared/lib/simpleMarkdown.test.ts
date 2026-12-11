import { describe, expect, it } from "vitest";
import {
  countWords,
  parseFrontmatter,
  parseMarkdownBlocks,
} from "./simpleMarkdown";

describe("simpleMarkdown", () => {
  it("parses frontmatter key-value pairs and strips surrounding quotes", () => {
    const raw = `---
title: "Studi Kasus SalesView"
author: Tim Engineering GiLabs
publishedAt: 2026-12-11
---

## Situasi awal

Paragraf pembuka.`;

    const doc = parseFrontmatter(raw);
    expect(doc.data).toEqual({
      title: "Studi Kasus SalesView",
      author: "Tim Engineering GiLabs",
      publishedAt: "2026-12-11",
    });
    expect(doc.body.trim().startsWith("## Situasi awal")).toBe(true);
  });

  it("parses h2 with slug id, h3, paragraphs, ul, ol, flow, and note blocks", () => {
    const body = `> Catatan penting untuk pembaca.
> Baris kedua catatan.

## Situasi awal & Masalah

Baris pertama paragraf
digabung dengan baris kedua.

### Subbagian teknis

- Item satu
- Item dua

1. Langkah pertama
2. Langkah kedua

\`\`\`flow
Karyawan ajukan permintaan

Atasan menyetujui
Purchasing terbitkan PO
\`\`\`
`;

    const blocks = parseMarkdownBlocks(body);
    expect(blocks).toEqual([
      {
        type: "note",
        text: "Catatan penting untuk pembaca. Baris kedua catatan.",
      },
      {
        type: "h2",
        text: "Situasi awal & Masalah",
        id: "situasi-awal-masalah",
      },
      {
        type: "p",
        text: "Baris pertama paragraf digabung dengan baris kedua.",
      },
      { type: "h3", text: "Subbagian teknis" },
      { type: "ul", items: ["Item satu", "Item dua"] },
      { type: "ol", items: ["Langkah pertama", "Langkah kedua"] },
      {
        type: "flow",
        steps: [
          "Karyawan ajukan permintaan",
          "Atasan menyetujui",
          "Purchasing terbitkan PO",
        ],
      },
    ]);
  });

  it("counts words accurately across prose and lists", () => {
    const body = `## Judul Pertama

Satu dua tiga empat lima.

- Enam tujuh
- Delapan`;

    expect(countWords(body)).toBe(10);
  });
});
