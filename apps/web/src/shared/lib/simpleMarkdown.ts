export interface MarkdownDoc {
  data: Record<string, string>;
  body: string;
}

export type MarkdownBlock =
  | { type: "h2"; text: string; id: string }
  | { type: "h3"; text: string }
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "flow"; steps: string[] }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "image"; src: string; alt: string }
  | { type: "note"; text: string };

/**
 * Parses a YAML-like frontmatter block delimited by `---` at the start of a Markdown document.
 * Matches the key/value rules expected by `scripts/check-blog-humanizer.mjs`.
 */
export function parseFrontmatter(raw: string): MarkdownDoc {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) {
    return { data: {}, body: raw };
  }

  const data: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.+)$/);
    if (kv) {
      data[kv[1].trim()] = kv[2].trim().replace(/^["']|["']$/g, "");
    }
  }

  return {
    data,
    body: raw.slice(match[0].length),
  };
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Parses a restricted, plain-text Markdown subset into typed blocks:
 * `## ` (h2 with slug id), `### ` (h3), consecutive `- ` (ul), consecutive `1. ` (ol),
 * fenced ```` ```flow ```` blocks (flow), consecutive `> ` (note), and paragraphs.
 *
 * Inline markup (bold, italic, inline links, inline code) is intentionally NOT supported;
 * body text is rendered as plain text so prose stays clean and free of HTML injection.
 */
export function parseMarkdownBlocks(body: string): MarkdownBlock[] {
  const lines = body.split(/\r?\n/);
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  const isTableRow = (line: string): boolean => {
    const t = line.trim();
    return t.startsWith("|") && t.endsWith("|") && t.slice(1, -1).includes("|");
  };

  const isTableDivider = (line: string): boolean => {
    const t = line.trim();
    if (!t.startsWith("|") || !t.endsWith("|")) return false;
    const cells = t.slice(1, -1).split("|").map((c) => c.trim());
    return cells.length >= 2 && cells.every((c) => /^:?-{3,}:?$/.test(c));
  };

  const parseTableCells = (line: string): string[] =>
    line
      .trim()
      .slice(1, -1)
      .split("|")
      .map((c) => c.trim());

  const isImageLine = (line: string): boolean =>
    /^!\[[^\]]*\]\((?:\/|https:\/\/media\.gilabs\.id\/)[^)\s]+\)$/.test(
      line.trim()
    );

  const isBlockBoundary = (line: string): boolean => {
    const trimmed = line.trim();
    return (
      trimmed === "" ||
      /^##\s+/.test(trimmed) ||
      /^###\s+/.test(trimmed) ||
      /^-\s+/.test(trimmed) ||
      /^\d+\.\s+/.test(trimmed) ||
      /^>\s?/.test(trimmed) ||
      /^```flow\s*$/.test(trimmed) ||
      isTableRow(trimmed) ||
      isImageLine(trimmed)
    );
  };

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (trimmed === "") {
      i += 1;
      continue;
    }

    if (/^```flow\s*$/.test(trimmed)) {
      const steps: string[] = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i].trim())) {
        const step = lines[i].trim();
        if (step !== "") {
          steps.push(step);
        }
        i += 1;
      }
      if (i < lines.length && /^```\s*$/.test(lines[i].trim())) {
        i += 1;
      }
      if (steps.length > 0) {
        blocks.push({ type: "flow", steps });
      }
      continue;
    }

    if (/^##\s+/.test(trimmed)) {
      const text = trimmed.replace(/^##\s+/, "").trim();
      blocks.push({ type: "h2", text, id: slugifyHeading(text) });
      i += 1;
      continue;
    }

    if (/^###\s+/.test(trimmed)) {
      const text = trimmed.replace(/^###\s+/, "").trim();
      blocks.push({ type: "h3", text });
      i += 1;
      continue;
    }

    if (/^-\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^-\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^-\s+/, "").trim());
        i += 1;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, "").trim());
        i += 1;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    const imgMatch = trimmed.match(
      /^!\[([^\]]*)\]\(((?:\/|https:\/\/media\.gilabs\.id\/)[^)\s]+)\)$/
    );
    if (imgMatch) {
      blocks.push({
        type: "image",
        alt: imgMatch[1].trim(),
        src: imgMatch[2].trim(),
      });
      i += 1;
      continue;
    }

    if (isTableRow(trimmed) && i + 1 < lines.length && isTableDivider(lines[i + 1])) {
      const headers = parseTableCells(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && isTableRow(lines[i])) {
        rows.push(parseTableCells(lines[i]));
        i += 1;
      }
      if (headers.length >= 2 && rows.length > 0) {
        blocks.push({ type: "table", headers, rows });
      }
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      const noteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        noteLines.push(lines[i].trim().replace(/^>\s?/, "").trim());
        i += 1;
      }
      blocks.push({ type: "note", text: noteLines.join(" ").trim() });
      continue;
    }

    const paraLines: string[] = [];
    while (i < lines.length && !isBlockBoundary(lines[i])) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: "p", text: paraLines.join(" ") });
    }
  }

  return blocks;
}

/**
 * Counts words in Markdown body prose while ignoring fenced flow block delimiters.
 */
export function countWords(body: string): number {
  const cleaned = body
    .replace(/```[a-zA-Z0-9_-]*\s*/g, " ")
    .replace(/```/g, " ")
    .replace(/[#>\-|]/g, " ")
    .trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}
