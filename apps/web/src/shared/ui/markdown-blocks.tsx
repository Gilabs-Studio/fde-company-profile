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
                className="scroll-mt-24 text-xl sm:text-2xl font-semibold tracking-tight text-foreground pt-8 first:pt-0"
              >
                {block.text}
              </h2>
            );

          case "h3":
            return (
              <h3
                key={`h3-${idx}`}
                className="text-base sm:text-lg font-semibold text-foreground pt-4"
              >
                {block.text}
              </h3>
            );

          case "p":
            return (
              <p
                key={`p-${idx}`}
                className="text-base text-foreground/85 leading-7 sm:leading-8"
              >
                {block.text}
              </p>
            );

          case "ul":
            return (
              <ul
                key={`ul-${idx}`}
                className="list-disc pl-6 space-y-2 text-base text-foreground/85 leading-7"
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
                className="list-decimal pl-6 space-y-2 text-base text-foreground/85 leading-7"
              >
                {block.items.map((item, itemIdx) => (
                  <li key={`ol-${idx}-${itemIdx}`}>{item}</li>
                ))}
              </ol>
            );

          case "table":
            return (
              <div
                key={`table-${idx}`}
                className="overflow-x-auto border border-border rounded-lg my-4"
              >
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border bg-surface-sunken">
                      {block.headers.map((header, hIdx) => (
                        <th
                          key={`th-${idx}-${hIdx}`}
                          scope="col"
                          className="px-4 py-3 font-semibold text-foreground align-bottom"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {block.rows.map((row, rIdx) => (
                      <tr key={`tr-${idx}-${rIdx}`}>
                        {row.map((cell, cIdx) => (
                          <td
                            key={`td-${idx}-${rIdx}-${cIdx}`}
                            className={
                              cIdx === 0
                                ? "px-4 py-3 font-medium text-foreground align-top"
                                : "px-4 py-3 text-muted-foreground leading-relaxed align-top tabular-nums"
                            }
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          case "image":
            return (
              <figure key={`img-${idx}`} className="space-y-2 py-2">
                <div className="overflow-hidden rounded-lg border border-border bg-surface-sunken">
                  <img
                    src={block.src}
                    alt={block.alt}
                    width={1280}
                    height={720}
                    loading="lazy"
                    decoding="async"
                    className="w-full aspect-video object-cover object-center"
                  />
                </div>
                {block.alt ? (
                  <figcaption className="text-xs text-muted-foreground">
                    {block.alt}
                  </figcaption>
                ) : null}
              </figure>
            );

          case "note":
            return (
              <blockquote
                key={`note-${idx}`}
                className="border-l-2 border-foreground/40 bg-surface-sunken/60 pl-4 pr-4 py-3 text-sm sm:text-base text-foreground/90 leading-relaxed my-4"
              >
                {block.text}
              </blockquote>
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
