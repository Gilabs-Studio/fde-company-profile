// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  countWords,
  parseFrontmatter,
  parseMarkdownBlocks,
} from "@/shared/lib/simpleMarkdown";
import {
  CASE_STUDIES,
  CASE_STUDY_SLUGS,
  getCaseStudyBySlug,
} from "./caseStudies.data";

describe("caseStudies content & SEO invariants", () => {
  it("ensures every case study slug has a valid long-form markdown file matching metadata", () => {
    expect(CASE_STUDIES.length).toBe(CASE_STUDY_SLUGS.length);

    for (const slug of CASE_STUDY_SLUGS) {
      const study = getCaseStudyBySlug(slug);
      const mdPath = path.join(
        process.cwd(),
        "src",
        "content",
        "studi-kasus",
        `${slug}.md`
      );
      expect(fs.existsSync(mdPath), `Missing markdown file: ${mdPath}`).toBe(
        true
      );

      const raw = fs.readFileSync(mdPath, "utf-8");
      const { data, body } = parseFrontmatter(raw);

      expect(data.title).toBe(study.title);
      expect(data.description).toBe(study.metaDescription);
      expect(data.kind).toBe(study.kind);
      expect(countWords(body)).toBeGreaterThanOrEqual(850);
      expect(body).not.toContain("—");
      expect(body).not.toContain(" -- ");

      const blocks = parseMarkdownBlocks(body);
      const hasFlow = blocks.some((block) => block.type === "flow");
      expect(hasFlow, `Expected flow block in ${slug}.md`).toBe(true);
    }
  });

  it("enforces unique primaryKeyword and valid SEO metadata lengths across all case studies", () => {
    const primaryKeywords = new Set<string>();

    for (const study of CASE_STUDIES) {
      expect(study.primaryKeyword.trim().length).toBeGreaterThan(0);
      expect(
        primaryKeywords.has(study.primaryKeyword.toLowerCase()),
        `Duplicate primaryKeyword: ${study.primaryKeyword}`
      ).toBe(false);
      primaryKeywords.add(study.primaryKeyword.toLowerCase());

      expect(study.metaTitle.length).toBeLessThanOrEqual(60);
      expect(study.metaTitle).not.toMatch(/\|\s*GiLabs/i);
      expect(study.metaDescription.length).toBeGreaterThanOrEqual(110);
      expect(study.metaDescription.length).toBeLessThanOrEqual(160);
    }
  });
});
