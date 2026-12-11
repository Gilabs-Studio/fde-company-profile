import * as React from "react";
import { ArrowDown } from "lucide-react";
import type { MarkdownBlock } from "@/shared/lib/simpleMarkdown";

export interface MarkdownBlocksProps {
  blocks: ReadonlyArray<MarkdownBlock>;
}

/**
 * Pure presentational renderer for parsed `simpleMarkdown` blocks using semantic design tokens.
 */
export function MarkdownBlocks({ blocks }: MarkdownBlocksProps) {
  return (
    <div className="space-y-4">
      {blocks.map((block, idx) => {
        switch (block.type) {
          case "h2":
            return (
              <h2
                key={`${block.id}-${idx}`}
                id={block.id}
                className="scroll-mt-24 text-2xl sm:text-3xl font-normal tracking-tight text-foreground pt-10"
              >
                {block.text}
              </h2>
            );

          case "h3":
            return (
              <h3
                key={`h3-${idx}`}
                className="text-lg font-medium text-foreground pt-4"
              >
                {block.text}
              </h3>
            );

          case "p":
            return (
              <p
                key={`p-${idx}`}
                className="text-sm sm:text-base text-muted-foreground leading-relaxed"
              >
                {block.text}
              </p>
            );

          case "ul":
            return (
              <ul
                key={`ul-${idx}`}
                className="list-disc pl-5 space-y-2 text-sm sm:text-base text-foreground/90 leading-relaxed"
              >
                {block.items.map((item, itemIdx) => (
                  <li key={`ul-${idx}-${itemIdx}`}>{item}</li>
                ))}
              </ul>
            );

          case "ol":
            return (
              <ol
                key={`ol-${idx}`}
                className="list-decimal pl-5 space-y-2 text-sm sm:text-base text-foreground/90 leading-relaxed"
              >
                {block.items.map((item, itemIdx) => (
                  <li key={`ol-${idx}-${itemIdx}`}>{item}</li>
                ))}
              </ol>
            );

          case "note":
            return (
              <div
                key={`note-${idx}`}
                role="note"
                className="threads-container p-4 text-sm text-muted-foreground leading-relaxed"
              >
                {block.text}
              </div>
            );

          case "flow":
            return (
              <ol
                key={`flow-${idx}`}
                aria-label="Alur kerja sistem"
                className="space-y-2 py-2"
              >
                {block.steps.map((step, stepIdx) => (
                  <li key={`flow-${idx}-${stepIdx}`} className="space-y-2">
                    <div className="threads-container px-4 py-3 text-sm text-foreground">
                      <span className="text-muted-foreground mr-2">{stepIdx + 1}.</span>
                      {step}
                    </div>
                    {stepIdx < block.steps.length - 1 ? (
                      <div className="flex justify-center" aria-hidden="true">
                        <ArrowDown className="h-4 w-4 text-muted-foreground" />
                      </div>
                    ) : null}
                  </li>
                ))}
              </ol>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
