import { useEffect, useRef, useState, type ReactNode } from "react";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { LinkPlugin } from "@lexical/react/LexicalLinkPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
    $getRoot,
    $getSelection,
    $isRangeSelection,
    FORMAT_TEXT_COMMAND,
    REDO_COMMAND,
    UNDO_COMMAND,
    type ElementNode,
} from "lexical";
import {
    $createHeadingNode,
    $createQuoteNode,
    HeadingNode,
    QuoteNode,
} from "@lexical/rich-text";
import {
    INSERT_ORDERED_LIST_COMMAND,
    INSERT_UNORDERED_LIST_COMMAND,
    ListItemNode,
    ListNode,
} from "@lexical/list";
import { LinkNode, TOGGLE_LINK_COMMAND } from "@lexical/link";
import {
    INSERT_TABLE_COMMAND,
    registerTablePlugin,
    TableCellNode,
    TableNode,
    TableRowNode,
} from "@lexical/table";
import { $setBlocksType } from "@lexical/selection";
import {
    IconArrowBackUp,
    IconArrowForwardUp,
    IconBlockquote,
    IconBold,
    IconH1,
    IconH2,
    IconItalic,
    IconLink,
    IconList,
    IconListNumbers,
    IconTable,
    IconUnlink,
    IconUnderline,
} from "@tabler/icons-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { $readDocument, $writeDocument } from "./rich-text-codec";
import type { RichTextDocument } from "./rich-text-model";

const theme = {
    paragraph: "mb-2 last:mb-0",
    heading: {
        h1: "mt-3 mb-2 text-xl font-bold first:mt-0",
        h2: "mt-3 mb-2 text-lg font-semibold first:mt-0",
    },
    quote: "my-2 border-s-2 border-border ps-3 text-muted-foreground",
    list: {
        ul: "mb-2 list-disc ps-6",
        ol: "mb-2 list-decimal ps-6",
        listitem: "mb-1",
    },
    text: {
        bold: "font-bold",
        italic: "italic",
        underline: "underline",
    },
    link: "text-primary underline underline-offset-2",
    table: "my-2 w-full border-collapse text-sm",
    tableCell: "border border-border px-2 py-1 align-top",
    tableCellHeader:
        "border border-border bg-muted px-2 py-1 align-top text-start font-medium",
    tableSelection: "bg-primary/10",
};

/**
 * The editing half of the minutes editor: Lexical owns the caret, the marks
 * and the undo history, and `rich-text-codec` translates its tree to the stored
 * allowlist on every change.
 *
 * `value` is the seed, not a controlled value — Lexical keeps its own state, so
 * a new seed (a dialog opening on another meeting) replaces the tree once and
 * typing is never fought by a re-render.
 */
export function RichTextEditor({
    value,
    onChange,
    placeholder,
    ariaLabel,
    className,
}: {
    value: RichTextDocument;
    /** Called on every real edit; the second argument counts visible characters. */
    onChange: (document: RichTextDocument, visibleChars: number) => void;
    placeholder: string;
    ariaLabel: string;
    className?: string;
}) {
    return (
        <LexicalComposer
            initialConfig={{
                namespace: "meeting-minutes",
                nodes: [
                    HeadingNode,
                    QuoteNode,
                    ListNode,
                    ListItemNode,
                    LinkNode,
                    TableNode,
                    TableRowNode,
                    TableCellNode,
                ],
                theme,
                onError: (error) => {
                    throw error;
                },
            }}
        >
            <EditorFrame
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                ariaLabel={ariaLabel}
                className={className}
            />
        </LexicalComposer>
    );
}

function EditorFrame({
    value,
    onChange,
    placeholder,
    ariaLabel,
    className,
}: {
    value: RichTextDocument;
    onChange: (document: RichTextDocument, visibleChars: number) => void;
    placeholder: string;
    ariaLabel: string;
    className?: string;
}) {
    const [editor] = useLexicalComposerContext();
    const seeded = useRef<RichTextDocument | null>(null);

    useEffect(() => {
        if (seeded.current === value) {
            return;
        }

        seeded.current = value;
        editor.update(() => {
            $writeDocument(value);
        });
    }, [editor, value]);

    return (
        <div
            className={cn(
                "rounded-lg border bg-background shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
                className,
            )}
        >
            <EditorToolbar />
            <div className="relative">
                <RichTextPlugin
                    contentEditable={
                        <ContentEditable
                            aria-label={ariaLabel}
                            dir="auto"
                            className="min-h-40 px-3 py-2 text-sm leading-7 outline-none"
                        />
                    }
                    placeholder={
                        <div className="text-muted-foreground pointer-events-none absolute inset-x-3 top-2 text-sm">
                            {placeholder}
                        </div>
                    }
                    ErrorBoundary={LexicalErrorBoundary}
                />
                <HistoryPlugin />
                <ListPlugin />
                <LinkPlugin />
                <TableSetup />
                <OnChangePlugin
                    ignoreSelectionChange
                    onChange={(state) => {
                        state.read(() => {
                            onChange(
                                $readDocument(),
                                $getRoot().getTextContent().length,
                            );
                        });
                    }}
                />
            </div>
        </div>
    );
}

/**
 * Listens for `INSERT_TABLE_COMMAND`. Nested tables are already off — it is the
 * plugin's default — and the server's allowlist refuses one for the same
 * reason: a cell holds inline runs, so a table inside one has nowhere to be
 * stored.
 */
function TableSetup() {
    const [editor] = useLexicalComposerContext();

    useEffect(() => registerTablePlugin(editor), [editor]);

    return null;
}

function EditorToolbar() {
    const [editor] = useLexicalComposerContext();
    const [linking, setLinking] = useState(false);
    const [linkUrl, setLinkUrl] = useState("");

    function setBlock(create: () => ElementNode) {
        editor.update(() => {
            const selection = $getSelection();

            if ($isRangeSelection(selection)) {
                $setBlocksType(selection, create);
            }
        });
    }

    function applyLink() {
        const url = linkUrl.trim();

        if (url !== "") {
            editor.dispatchCommand(TOGGLE_LINK_COMMAND, url);
        }

        setLinkUrl("");
        setLinking(false);
    }

    return (
        <div className="flex flex-wrap items-center gap-1 border-b px-1.5 py-1">
            <Tool
                label={t("boardMeetings.richText.bold")}
                icon={<IconBold />}
                onClick={() =>
                    editor.dispatchCommand(FORMAT_TEXT_COMMAND, "bold")
                }
            />
            <Tool
                label={t("boardMeetings.richText.italic")}
                icon={<IconItalic />}
                onClick={() =>
                    editor.dispatchCommand(FORMAT_TEXT_COMMAND, "italic")
                }
            />
            <Tool
                label={t("boardMeetings.richText.underline")}
                icon={<IconUnderline />}
                onClick={() =>
                    editor.dispatchCommand(FORMAT_TEXT_COMMAND, "underline")
                }
            />
            <Separator />
            <Tool
                label={t("boardMeetings.richText.heading1")}
                icon={<IconH1 />}
                onClick={() => setBlock(() => $createHeadingNode("h1"))}
            />
            <Tool
                label={t("boardMeetings.richText.heading2")}
                icon={<IconH2 />}
                onClick={() => setBlock(() => $createHeadingNode("h2"))}
            />
            <Tool
                label={t("boardMeetings.richText.quote")}
                icon={<IconBlockquote />}
                onClick={() => setBlock(() => $createQuoteNode())}
            />
            <Separator />
            <Tool
                label={t("boardMeetings.richText.bulletList")}
                icon={<IconList />}
                onClick={() =>
                    editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined)
                }
            />
            <Tool
                label={t("boardMeetings.richText.orderedList")}
                icon={<IconListNumbers />}
                onClick={() =>
                    editor.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined)
                }
            />
            <Tool
                label={t("boardMeetings.richText.table")}
                icon={<IconTable />}
                onClick={() =>
                    editor.dispatchCommand(INSERT_TABLE_COMMAND, {
                        rows: "2",
                        columns: "2",
                        includeHeaders: true,
                    })
                }
            />
            <Separator />
            <Tool
                label={t("boardMeetings.richText.link")}
                icon={<IconLink />}
                onClick={() => setLinking((open) => !open)}
            />
            <Tool
                label={t("boardMeetings.richText.unlink")}
                icon={<IconUnlink />}
                onClick={() => editor.dispatchCommand(TOGGLE_LINK_COMMAND, null)}
            />
            <Separator />
            <Tool
                label={t("boardMeetings.richText.undo")}
                icon={<IconArrowBackUp />}
                onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
            />
            <Tool
                label={t("boardMeetings.richText.redo")}
                icon={<IconArrowForwardUp />}
                onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
            />

            {linking && (
                <div className="flex w-full items-center gap-1.5 px-1 py-1">
                    <Input
                        value={linkUrl}
                        onChange={(event) => setLinkUrl(event.target.value)}
                        placeholder={t("boardMeetings.richText.linkPlaceholder")}
                        dir="ltr"
                        className="h-8"
                        onKeyDown={(event) => {
                            if (event.key === "Enter") {
                                event.preventDefault();
                                applyLink();
                            }
                        }}
                    />
                    <Button type="button" size="sm" onClick={applyLink}>
                        {t("boardMeetings.richText.linkApply")}
                    </Button>
                </div>
            )}
        </div>
    );
}

function Tool({
    label,
    icon,
    onClick,
}: {
    label: string;
    icon: ReactNode;
    onClick: () => void;
}) {
    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={label}
            title={label}
            onClick={onClick}
            className="text-muted-foreground hover:text-foreground size-7 [&_svg]:size-4"
        >
            {icon}
        </Button>
    );
}

function Separator() {
    return <span aria-hidden className="bg-border mx-0.5 h-5 w-px" />;
}
