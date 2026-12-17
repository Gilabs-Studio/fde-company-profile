// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  countWords,
  parseFrontmatter,
  parseMarkdownBlocks,
} from "@/shared/lib/simpleMarkdown";
import { BLOG_POSTS, BLOG_SLUGS, getBlogPostBySlug } from "./blog.data";

describe("blog content & SEO invariants", () => {
  it("ensures all 9 blog slugs have valid long-form markdown files matching metadata", () => {
    expect(BLOG_SLUGS.length).toBe(9);
    expect(BLOG_POSTS.length).toBe(BLOG_SLUGS.length);

    for (const slug of BLOG_SLUGS) {
      const post = getBlogPostBySlug(slug);
      expect(post, `Missing blog metadata for slug: ${slug}`).toBeDefined();

      const mdPath = path.join(
        process.cwd(),
        "src",
        "content",
        "blog",
        `${slug}.md`
      );
      expect(fs.existsSync(mdPath), `Missing markdown file: ${mdPath}`).toBe(
        true
      );

      const raw = fs.readFileSync(mdPath, "utf-8");
      const { body } = parseFrontmatter(raw);

      expect(countWords(body)).toBeGreaterThanOrEqual(950);
      expect(body).not.toContain("—");
      expect(body).not.toContain(" -- ");

      const blocks = parseMarkdownBlocks(body);
      const hasFlow = blocks.some((block) => block.type === "flow");
      expect(hasFlow, `Expected flow block in ${slug}.md`).toBe(true);

      const hasTable = blocks.some((block) => block.type === "table");
      expect(hasTable, `Expected table block in ${slug}.md`).toBe(true);
    }
  });

  it("enforces unique primaryKeyword, zero em-dashes, and valid SEO metadata lengths across all blog posts", () => {
    const primaryKeywords = new Set<string>();

    for (const post of BLOG_POSTS) {
      expect(post.primaryKeyword.trim().length).toBeGreaterThan(0);
      expect(
        primaryKeywords.has(post.primaryKeyword.toLowerCase()),
        `Duplicate primaryKeyword: ${post.primaryKeyword}`
      ).toBe(false);
      primaryKeywords.add(post.primaryKeyword.toLowerCase());

      expect(post.metaTitle.length).toBeLessThanOrEqual(60);
      expect(post.metaTitle).not.toMatch(/\|\s*GiLabs/i);
      expect(post.metaDescription.length).toBeGreaterThanOrEqual(110);
      expect(post.metaDescription.length).toBeLessThanOrEqual(160);

      const textFields = [
        post.title,
        post.summary,
        post.metaTitle,
        post.metaDescription,
        ...post.faqs.flatMap((faq) => [faq.question, faq.answer]),
        ...post.relatedLinks.flatMap((link) => [link.label, link.description]),
      ];

      for (const value of textFields) {
        expect(value).not.toContain("—");
        expect(value).not.toContain(" -- ");
      }
    }
  });
});
