import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import type {
    RichTextBlock,
    RichTextDocument,
    RichTextInline,
} from "./rich-text-model";

/**
 * The reading half: a stored document rendered as ordinary elements.
 *
 * Deliberately not a read-only Lexical instance — a viewer that boots an editor
 * ships the editor bundle to every page a person only reads, and the displayed
 * shape is a small fixed list that plain JSX renders more predictably than a
 * re-instantiated editor does.
 *
 * `shortcut: image blocks are skipped until slice 04 renders them, when that
 * node can first be created`
 */
export function RichTextContent({
    document,
    className,
}: {
    document: RichTextDocument;
    className?: string;
}) {
    if (document.root.length === 0) {
        return null;
    }

    return (
        <div className={cn("flex flex-col gap-3 text-sm leading-7", className)}>
            {document.root.map((block, index) => (
                <BlockView key={index} block={block} />
            ))}
        </div>
    );
}

function BlockView({ block }: { block: RichTextBlock }) {
    switch (block.type) {
        case "paragraph":
            return (
                <p dir={directionOf(block.children)}>
                    <InlineView inline={block.children} />
                </p>
            );
        case "heading":
            return block.level === 1 ? (
                <h3 className="text-lg font-bold" dir={directionOf(block.children)}>
                    <InlineView inline={block.children} />
                </h3>
            ) : (
                <h4 className="font-semibold" dir={directionOf(block.children)}>
                    <InlineView inline={block.children} />
                </h4>
            );
        case "quote":
            return (
                <blockquote
                    className="text-muted-foreground border-s-2 ps-3"
                    dir={directionOf(block.children)}
                >
                    <InlineView inline={block.children} />
                </blockquote>
            );
        case "list": {
            const items = block.children.map((item, index) => (
                <li key={index}>
                    <InlineView inline={item.children} />
                </li>
            ));

            return block.ordered ? (
                <ol className="list-decimal ps-6">{items}</ol>
            ) : (
                <ul className="list-disc ps-6">{items}</ul>
            );
        }
        case "table":
            return (
                <table className="w-full border-collapse text-sm">
                    <tbody>
                        {block.rows.map((row, rowIndex) => (
                            <tr key={rowIndex}>
                                {row.map((cell, cellIndex) =>
                                    cell.header === true ? (
                                        <th
                                            key={cellIndex}
                                            dir={directionOf(cell.children)}
                                            className="border border-border bg-muted px-2 py-1 text-start align-top font-medium"
                                        >
                                            <InlineView inline={cell.children} />
                                        </th>
                                    ) : (
                                        <td
                                            key={cellIndex}
                                            dir={directionOf(cell.children)}
                                            className="border border-border px-2 py-1 align-top"
                                        >
                                            <InlineView inline={cell.children} />
                                        </td>
                                    ),
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            );
        default:
            return null;
    }
}

function InlineView({ inline }: { inline: RichTextInline[] }) {
    return (
        <>
            {inline.map((item, index) => {
                if (item.type === "linebreak") {
                    return <br key={index} />;
                }

                let content: ReactNode = item.value;

                if (item.underline) {
                    content = <u>{content}</u>;
                }

                if (item.italic) {
                    content = <em>{content}</em>;
                }

                if (item.bold) {
                    content = <strong>{content}</strong>;
                }

                if (item.link !== undefined && item.link !== "") {
                    content = (
                        <a
                            href={item.link}
                            className="text-primary underline underline-offset-2"
                            target="_blank"
                            rel="noreferrer noopener"
                        >
                            {content}
                        </a>
                    );
                }

                return <span key={index}>{content}</span>;
            })}
        </>
    );
}

/**
 * A paragraph's direction, taken from its first directional run. Untyped
 * paragraphs inherit the container's `dir`, which is RTL in this app — so only
 * a pasted or explicitly marked English block needs an override.
 */
function directionOf(inline: RichTextInline[]): "ltr" | "rtl" | undefined {
    for (const item of inline) {
        if (item.type === "text" && item.dir !== undefined) {
            return item.dir;
        }
    }

    return undefined;
}
