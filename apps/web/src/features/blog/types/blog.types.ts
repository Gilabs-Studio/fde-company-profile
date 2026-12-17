import type { MarkdownBlock } from "@/shared/lib/simpleMarkdown";

export type BlogSlug =
  | "hercules-ai-app-builder-vs-software-custom-bisnis"
  | "ai-app-builder-vs-daas-indonesia"
  | "xqc-vibe-coding-brutal-pelajaran-software-bisnis"
  | "mengenal-forward-deployed-engineer-indonesia"
  | "jasa-fde-vs-software-house-indonesia"
  | "jasa-forward-development-indonesia-panduan-bisnis"
  | "cara-kerja-fde-untuk-perusahaan-non-tech"
  | "rekrut-developer-in-house-vs-daas-indonesia"
  | "mengapa-ai-generated-apps-butuh-engineer";

export type BlogCategory = "all" | "news" | "engineering" | "business-systems";

export interface BlogFaqItem {
  question: string;
  answer: string;
}

export interface BlogRelatedLink {
  href: string;
  label: string;
  description: string;
}

export interface BlogPostMeta {
  slug: BlogSlug;
  title: string;
  summary: string;
  metaTitle: string;
  metaDescription: string;
  primaryKeyword: string;
  keywords: ReadonlyArray<string>;
  category: Exclude<BlogCategory, "all">;
  categoryLabel: string;
  author: string;
  publishedAt: string;
  updatedAt: string;
  coverImage: string;
  coverImageAlt: string;
  coverCaption?: string;
  faqs: ReadonlyArray<BlogFaqItem>;
  relatedLinks: ReadonlyArray<BlogRelatedLink>;
}

export interface BlogStory {
  blocks: ReadonlyArray<MarkdownBlock>;
  wordCount: number;
  readingMinutes: number;
}

export interface BlogIndexState {
  headerSurface: "hero" | "dark" | "light";
  selectedCategory: BlogCategory;
  setSelectedCategory: (category: BlogCategory) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filteredPosts: ReadonlyArray<BlogPostMeta>;
}
