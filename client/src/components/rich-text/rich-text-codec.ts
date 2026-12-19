/**
 * The bridge between Lexical's own tree and the stored allowlist.
 *
 * Both directions live here, side by side, on purpose: the projector on the
 * server trusts this shape, so a reader of one half has to be able to check
 * the other without hunting for it.
 *
 * `shortcut: only the node types the toolbar can create are mapped — an unknown
 * pasted block is dropped rather than blocking the save, when Word paste lands
 * in 05`
 */
import {
    $createLineBreakNode,
    $createParagraphNode,
    $createTextNode,
    $getRoot,
    $isLineBreakNode,
    $isParagraphNode,
    $isTextNode,
    ElementNode,
    type LexicalNode,
} from "lexical";
import {
    $createHeadingNode,
    $createQuoteNode,
    $isHeadingNode,
    $isQuoteNode,
} from "@lexical/rich-text";
import {
    $createListItemNode,
    $createListNode,
    $isListItemNode,
    $isListNode,
    ListItemNode,
} from "@lexical/list";
import { $createLinkNode, $isLinkNode } from "@lexical/link";
import {
    $createTableCellNode,
    $createTableNode,
    $createTableRowNode,
    $isTableCellNode,
    $isTableNode,
    $isTableRowNode,
    TableCellHeaderStates,
    type TableCellNode,
    type TableRowNode,
} from "@lexical/table";

import { $createImageNode, $isImageNode } from "./rich-text-image-node";
import type {
    RichTextBlock,
    RichTextDocument,
    RichTextInline,
    RichTextListItem,
    RichTextTableCell,
} from "./rich-text-model";

/** Read the editor's tree into the stored shape. Call inside `editor.read`. */
export function $readDocument(): RichTextDocument {
    const blocks: RichTextBlock[] = [];

    for (const node of $getRoot().getChildren()) {
        const block = blockOf(node);

        if (block !== null) {
            blocks.push(block);
        }
    }

    return { root: blocks };
}

/** Replace the editor's tree with a stored document. Call inside `editor.update`. */
export function $writeDocument(document: RichTextDocument): void {
    const root = $getRoot();
    root.clear();

    const blocks = document.root
        .map(blockToNode)
        .filter((node): node is LexicalNode => node !== null);

    root.append(...(blocks.length > 0 ? blocks : [$createParagraphNode()]));
}

function blockOf(node: LexicalNode): RichTextBlock | null {
    if ($isImageNode(node)) {
        const alt = node.getAlt();
        const width = node.getWidth();
        const align = node.getAlign();

        return {
            type: "image",
            document_id: node.getDocumentId(),
            ...(alt !== undefined ? { alt } : {}),
            ...(width !== undefined ? { width } : {}),
            ...(align !== undefined ? { align } : {}),
        };
    }

    if ($isTableNode(node)) {
        const rows = node
            .getChildren()
            .filter((row): row is TableRowNode => $isTableRowNode(row))
            .map((row) =>
                row
                    .getChildren()
                    .filter((cell): cell is TableCellNode => $isTableCellNode(cell))
                    .map(cellOf),
            );
        const columns = rows[0]?.length ?? 0;
        const colWidths = node.getColWidths();
        const widths =
            colWidths !== undefined &&
            colWidths.length === columns &&
            colWidths.every(
                (value) =>
                    Number.isFinite(value) && value >= 20 && value <= 5000,
            )
                ? colWidths.map((value) => Math.round(value))
                : undefined;

        return {
            type: "table",
            rows,
            ...(widths !== undefined ? { widths } : {}),
        };
    }

    if ($isListNode(node)) {
        return {
            type: "list",
            ordered: node.getListType() === "number",
            children: node
                .getChildren()
                .filter((child): child is ListItemNode => $isListItemNode(child))
                .map(
                    (item): RichTextListItem => ({
                        type: "listitem",
                        children: inlineOf(item),
                    }),
                ),
        };
    }

    if ($isHeadingNode(node)) {
        return {
            type: "heading",
            level: node.getTag() === "h1" ? 1 : 2,
            children: inlineOf(node),
        };
    }

    if ($isQuoteNode(node)) {
        return { type: "quote", children: inlineOf(node) };
    }

    if ($isParagraphNode(node)) {
        return { type: "paragraph", children: inlineOf(node) };
    }

    return null;
}

/**
 * A cell stores inline runs, like a paragraph. Lexical keeps a paragraph inside
 * each cell, so the paragraphs are joined with a line break — the most a cell
 * may hold, since the server's allowlist stops at inline nodes.
 */
function cellOf(cell: TableCellNode): RichTextTableCell {
    const inline: RichTextInline[] = [];

    for (const child of cell.getChildren()) {
        if (!(child instanceof ElementNode)) {
            continue;
        }

        if (inline.length > 0) {
            inline.push({ type: "linebreak" });
        }

        inline.push(...inlineOf(child));
    }

    const stored: RichTextTableCell = { children: inline };

    if (cell.hasHeader()) {
        stored.header = true;
    }

    return stored;
}

function inlineOf(parent: ElementNode, link?: string): RichTextInline[] {
    const parentDir = parent.getDirection();
    const inline: RichTextInline[] = [];

    for (const child of parent.getChildren()) {
        if ($isLineBreakNode(child)) {
            inline.push({ type: "linebreak" });

            continue;
        }

        if ($isLinkNode(child)) {
            inline.push(...inlineOf(child, child.getURL()));

            continue;
        }

        if (!$isTextNode(child)) {
            continue;
        }

        const text: RichTextInline = { type: "text", value: child.getTextContent() };

        if (child.hasFormat("bold")) text.bold = true;
        if (child.hasFormat("italic")) text.italic = true;
        if (child.hasFormat("underline")) text.underline = true;
        if (link !== undefined) text.link = link;
        if (parentDir !== null) text.dir = parentDir;

        inline.push(text);
    }

    return inline;
}

function blockToNode(block: RichTextBlock): LexicalNode | null {
    switch (block.type) {
        case "image":
            return $createImageNode(
                block.document_id,
                block.alt,
                block.width,
                block.align,
            );
        case "paragraph":
            return withDirection(
                $createParagraphNode().append(...inlineToNodes(block.children)),
                block.children,
            );
        case "heading":
            return withDirection(
                $createHeadingNode(block.level === 1 ? "h1" : "h2").append(
                    ...inlineToNodes(block.children),
                ),
                block.children,
            );
        case "quote":
            return withDirection(
                $createQuoteNode().append(...inlineToNodes(block.children)),
                block.children,
            );
        case "list": {
            const list = $createListNode(block.ordered ? "number" : "bullet");

            return list.append(
                ...block.children.map((item) =>
                    withDirection(
                        $createListItemNode().append(
                            ...inlineToNodes(item.children),
                        ),
                        item.children,
                    ),
                ),
            );
        }
        case "table": {
            const table = $createTableNode();

            const columns = block.rows[0]?.length ?? 0;

            if (
                block.widths !== undefined &&
                block.widths.length === columns
            ) {
                table.setColWidths(block.widths);
            }

            return table.append(
                ...block.rows.map((row) =>
                    $createTableRowNode().append(
                        ...row.map((cell) =>
                            $createTableCellNode(
                                cell.header === true
                                    ? TableCellHeaderStates.ROW
                                    : TableCellHeaderStates.NO_STATUS,
                            ).append(
                                withDirection(
                                    $createParagraphNode().append(
                                        ...inlineToNodes(cell.children),
                                    ),
                                    cell.children,
                                ),
                            ),
                        ),
                    ),
                ),
            );
        }
        default:
            return null;
    }
}

function inlineToNodes(inline: RichTextInline[]): LexicalNode[] {
    return inline.map((item) => {
        if (item.type === "linebreak") {
            return $createLineBreakNode();
        }

        const node = $createTextNode(item.value);

        if (item.bold) node.toggleFormat("bold");
        if (item.italic) node.toggleFormat("italic");
        if (item.underline) node.toggleFormat("underline");

        if (item.link !== undefined && item.link !== "") {
            return $createLinkNode(item.link).append(node);
        }

        return node;
    });
}

/** Direction belongs to the block in Lexical, so a marked run lifts it there. */
function withDirection<T extends ElementNode>(
    node: T,
    inline: RichTextInline[],
): T {
    const dir = inline.find((item) => item.type === "text" && item.dir !== undefined);

    if (dir !== undefined && dir.type === "text" && dir.dir !== undefined) {
        node.setDirection(dir.dir);
    }

    return node;
}
