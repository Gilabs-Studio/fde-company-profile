import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export interface MarkdownTextProps {
  content: string;
  className?: string;
}

function isSafeHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function renderInlineMarkdown(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded bg-secondary text-foreground font-mono text-xs"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("[")) {
      const splitIdx = token.indexOf("](");
      if (splitIdx > 0) {
        const label = token.slice(1, splitIdx);
        const href = token.slice(splitIdx + 2, -1).trim();
        if (isSafeHttpUrl(href)) {
          nodes.push(
            <a
              key={key}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-info hover:underline break-all"
            >
              {label}
            </a>
          );
        } else {
          nodes.push(label);
        }
      } else {
        nodes.push(token);
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function renderLinesWithBreaks(lines: string[], keyPrefix: string): React.ReactNode {
  return lines.map((line, i) => (
    <React.Fragment key={`${keyPrefix}-l-${i}`}>
      {i > 0 && <br />}
      {renderInlineMarkdown(line, `${keyPrefix}-l-${i}`)}
    </React.Fragment>
  ));
}

export function MarkdownText({ content, className }: MarkdownTextProps) {
  const normalized = content.replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");
  const blocks: React.ReactNode[] = [];

  let i = 0;
  let blockIdx = 0;
  while (i < lines.length) {
    const line = lines[i];

    // Preserve explicit blank lines as vertical rhythm
    if (line.trim() === "") {
      i += 1;
      continue;
    }

    // Fenced code block
    if (line.trim().startsWith("```")) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push(
        <pre
          key={`b-${blockIdx++}`}
          className="p-3 rounded-lg bg-surface-sunken border border-border overflow-x-auto text-xs font-mono text-foreground"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      continue;
    }

    // Headings (#, ##, ###)
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const headingClass =
        level === 1
          ? "text-sm font-bold text-foreground"
          : level === 2
          ? "text-xs font-bold text-foreground"
          : "text-xs font-semibold text-foreground";
      blocks.push(
        <p key={`b-${blockIdx++}`} className={headingClass}>
          {renderInlineMarkdown(text, `h-${blockIdx}`)}
        </p>
      );
      i += 1;
      continue;
    }

    // Blockquote
    if (line.trim().startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`b-${blockIdx++}`}
          className="border-l-2 border-border-strong pl-3 text-xs text-muted-foreground italic"
        >
          {renderLinesWithBreaks(quoteLines, `q-${blockIdx}`)}
        </blockquote>
      );
      continue;
    }

    // Bullet list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ul key={`b-${blockIdx++}`} className="list-disc pl-4 space-y-1 text-xs text-muted-foreground">
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item, `ul-${blockIdx}-${idx}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol key={`b-${blockIdx++}`} className="list-decimal pl-4 space-y-1 text-xs text-muted-foreground">
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item, `ol-${blockIdx}-${idx}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (preserve internal single newlines as <br />)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("```") &&
      !/^(#{1,3})\s+/.test(lines[i]) &&
      !lines[i].trim().startsWith("> ") &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }
    blocks.push(
      <p key={`b-${blockIdx++}`} className="text-xs text-muted-foreground leading-relaxed">
        {renderLinesWithBreaks(paraLines, `p-${blockIdx}`)}
      </p>
    );
  }

  return <div className={cn("space-y-2 break-words", className)}>{blocks}</div>;
}

export interface MarkdownCollapsibleProps {
  content: string;
  maxChars?: number;
  maxLines?: number;
  className?: string;
}

export function MarkdownCollapsible({
  content,
  maxChars = 260,
  maxLines = 5,
  className,
}: MarkdownCollapsibleProps) {
  const [isExpanded, setIsExpanded] = React.useState(false);
  const hiddenRef = React.useRef<HTMLDivElement>(null);
  const contentId = React.useId();

  const normalized = content.replace(/\r\n/g, "\n").trim();
  const rawLines = normalized.split("\n");
  const needsCollapse = normalized.length > maxChars || rawLines.length > maxLines;

  let headText = normalized;
  let tailText = "";

  if (needsCollapse) {
    if (rawLines.length > maxLines) {
      headText = rawLines.slice(0, maxLines).join("\n");
      tailText = rawLines.slice(maxLines).join("\n");
    } else {
      const cutAt = normalized.lastIndexOf(" ", maxChars);
      const splitPos = cutAt > maxChars * 0.5 ? cutAt : maxChars;
      headText = normalized.slice(0, splitPos);
      tailText = normalized.slice(splitPos).trimStart();
    }
  }

  React.useEffect(() => {
    setIsExpanded(false);
  }, [content]);

  React.useEffect(() => {
    const el = hiddenRef.current;
    if (!el) return;
    if (!("onbeforematch" in HTMLElement.prototype)) {
      return;
    }
    const handleBeforeMatch = () => {
      setIsExpanded(true);
    };
    el.addEventListener("beforematch", handleBeforeMatch);
    return () => el.removeEventListener("beforematch", handleBeforeMatch);
  }, [needsCollapse]);

  if (!normalized) return null;

  if (!needsCollapse || !tailText) {
    return <MarkdownText content={normalized} className={className} />;
  }

  return (
    <div className={cn("space-y-1.5", className)}>
      <MarkdownText content={isExpanded ? headText : `${headText}...`} />
      <div
        id={contentId}
        ref={hiddenRef}
        {...({
          hidden: isExpanded ? undefined : "until-found",
        } as React.HTMLAttributes<HTMLDivElement>)}
      >
        <MarkdownText content={tailText} />
      </div>
      <button
        type="button"
        aria-expanded={isExpanded}
        aria-controls={contentId}
        onClick={() => setIsExpanded((prev) => !prev)}
        className="inline-flex items-center gap-1 text-xs font-medium text-foreground hover:underline cursor-pointer"
      >
        <span>{isExpanded ? "Sembunyikan" : "Lihat selengkapnya"}</span>
        <ChevronDown
          className={cn("h-3.5 w-3.5 transition-transform", isExpanded && "rotate-180")}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}
