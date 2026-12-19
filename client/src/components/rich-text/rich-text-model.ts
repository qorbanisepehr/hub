/**
 * The stored shape of a minutes document, mirrored from the server's
 * `App\Support\Text\RichTextDocument`.
 *
 * The server is the authority: it validates this allowlist and derives the
 * plain `minutes` text from it. A node type added here without being added
 * there is a 422, not a silent loss — so this file stays deliberately narrow.
 */
export type RichTextDir = "ltr" | "rtl";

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
    | { type: "table"; rows: RichTextTableCell[][] }
    | { type: "image"; document_id: number; alt?: string };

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
