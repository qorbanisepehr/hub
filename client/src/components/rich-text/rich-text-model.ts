/**
 * The stored shape of a minutes document, mirrored from the server's
 * `App\Support\Text\RichTextDocument`.
 *
 * The server is the authority: it validates this allowlist and derives the
 * plain `minutes` text from it. A node type added here without being added
 * there is a 422, not a silent loss — so this file stays deliberately narrow.
 */
export type RichTextDir = "ltr" | "rtl";

export type RichTextImageAlign = "start" | "center" | "end";

export type RichTextInline =
    | {
          type: "text";
          value: string;
          bold?: boolean;
          italic?: boolean;
          underline?: boolean;
          link?: string;
          dir?: RichTextDir;
      }
    | { type: "linebreak" };

export type RichTextListItem = {
    type: "listitem";
    children: RichTextInline[];
};

/**
 * A cell holds inline runs, like a paragraph — never a block, and never another
 * table. The server stops at inline nodes for exactly that reason, so a pasted
 * nested table flattens instead of becoming a 422.
 */
export type RichTextTableCell = {
    children: RichTextInline[];
    header?: boolean;
};

export type RichTextBlock =
    | { type: "paragraph"; children: RichTextInline[] }
    | { type: "quote"; children: RichTextInline[] }
    | { type: "heading"; level: 1 | 2; children: RichTextInline[] }
    | { type: "list"; ordered: boolean; children: RichTextListItem[] }
    | { type: "table"; rows: RichTextTableCell[][]; widths?: number[] }
    | {
          type: "image";
          document_id: number;
          alt?: string;
          /** Percentage of the content width, 10–100. Absent means natural size. */
          width?: number;
          align?: RichTextImageAlign;
      };

export interface RichTextDocument {
    root: RichTextBlock[];
}

/** What a stored image block needs from the meeting's attached documents. */
export interface RichTextImage {
    url: string;
    name: string;
}

/** Document id → serving URL. A missing id renders the stored placeholder. */
export type RichTextImageMap = Record<number, RichTextImage>;

/** Visible characters of a stored tree, for the counter before the first edit. */
export function richTextCharCount(document: RichTextDocument): number {
    let count = 0;

    const inline = (runs: RichTextInline[]) => {
        for (const run of runs) {
            if (run.type === "text") {
                count += run.value.length;
            }
        }
    };

    for (const block of document.root) {
        switch (block.type) {
            case "paragraph":
            case "quote":
            case "heading":
                inline(block.children);
                break;
            case "list":
                for (const item of block.children) {
                    inline(item.children);
                }
                break;
            case "table":
                for (const row of block.rows) {
                    for (const cell of row) {
                        inline(cell.children);
                    }
                }
                break;
            case "image":
                break;
        }
    }

    return count;
}

export function isRichTextDocumentEmpty(
    document: RichTextDocument | null | undefined,
): boolean {
    return !document || document.root.length === 0;
}

/**
 * A legacy row holds one plain string. The editor opens it as one paragraph
 * per blank-line-separated block — the same rule the server's projection uses
 * in the other direction, so an imported meeting round-trips without a
 * migration and without a paragraph merge.
 */
export function richTextFromPlain(plain: string | null): RichTextDocument {
    const blocks = (plain ?? "")
        .split(/\n{2,}/)
        .map((block) => block.trim())
        .filter((block) => block !== "");

    return {
        root: blocks.map((block) => ({
            type: "paragraph" as const,
            children: inlineFromPlain(block),
        })),
    };
}

function inlineFromPlain(block: string): RichTextInline[] {
    const children: RichTextInline[] = [];

    block.split("\n").forEach((part, index) => {
        if (index > 0) {
            children.push({ type: "linebreak" });
        }

        if (part !== "") {
            children.push({ type: "text", value: part });
        }
    });

    return children;
}
