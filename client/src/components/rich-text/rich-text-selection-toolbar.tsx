import { useEffect, useState } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
    $getSelection,
    $isRangeSelection,
    $isTextNode,
    FORMAT_TEXT_COMMAND,
} from "lexical";
import { TOGGLE_LINK_COMMAND } from "@lexical/link";
import {
    IconBold,
    IconClearFormatting,
    IconItalic,
    IconLink,
    IconUnderline,
} from "@tabler/icons-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { t } from "@/lib/i18n";
import { Tool, ToolbarSeparator } from "./rich-text-tool";

type BubbleState = {
    top: number;
    left: number;
    below: boolean;
    bold: boolean;
    italic: boolean;
    underline: boolean;
} | null;

/**
 * The toolbar that appears next to selected text. It mirrors the same
 * commands as the fixed toolbar but follows the selection, so a person editing
 * a sentence does not have to travel up to the toolbar and back for a bold.
 *
 * Positioned in the editor's own coordinate space rather than a portal: the
 * wrapper already scrolls with the content, and a fixed-position bubble would
 * have to chase scroll and resize events to stay attached.
 */
export function RichTextSelectionToolbar() {
    const [editor] = useLexicalComposerContext();
    const [bubble, setBubble] = useState<BubbleState>(null);
    const [linkOpen, setLinkOpen] = useState(false);
    const [linkUrl, setLinkUrl] = useState("");

    useEffect(
        () =>
            editor.registerUpdateListener(({ editorState }) => {
                editorState.read(() => {
                    const selection = $getSelection();
                    const root = editor.getRootElement();
                    const native = window.getSelection();

                    if (
                        !$isRangeSelection(selection) ||
                        selection.isCollapsed() ||
                        root === null ||
                        native === null ||
                        native.rangeCount === 0 ||
                        native.anchorNode === null ||
                        !root.contains(native.anchorNode)
                    ) {
                        setBubble(null);
                        setLinkOpen(false);

                        return;
                    }

                    const rect = native.getRangeAt(0).getBoundingClientRect();

                    if (rect.width === 0 && rect.height === 0) {
                        setBubble(null);

                        return;
                    }

                    const rootRect = root.getBoundingClientRect();
                    const below = rect.top - rootRect.top < 48;
                    const next: BubbleState = {
                        top: below
                            ? rect.bottom - rootRect.top + 6
                            : rect.top - rootRect.top - 6,
                        left: Math.min(
                            Math.max(rect.left - rootRect.left + rect.width / 2, 100),
                            Math.max(100, rootRect.width - 100),
                        ),
                        below,
                        bold: selection.hasFormat("bold"),
                        italic: selection.hasFormat("italic"),
                        underline: selection.hasFormat("underline"),
                    };

                    setBubble((previous) =>
                        previous !== null &&
                        previous.top === next.top &&
                        previous.left === next.left &&
                        previous.below === next.below &&
                        previous.bold === next.bold &&
                        previous.italic === next.italic &&
                        previous.underline === next.underline
                            ? previous
                            : next,
                    );
                });
            }),
        [editor],
    );

    function clearFormatting() {
        editor.update(() => {
            const selection = $getSelection();

            if (!$isRangeSelection(selection)) {
                return;
            }

            selection.setFormat(0);
            selection.getNodes().forEach((node) => {
                if ($isTextNode(node)) {
                    node.setFormat(0);
                }
            });
        });
        editor.dispatchCommand(TOGGLE_LINK_COMMAND, null);
    }

    function applyLink() {
        const url = linkUrl.trim();

        if (url !== "") {
            editor.dispatchCommand(TOGGLE_LINK_COMMAND, url);
        }

        setLinkUrl("");
        setLinkOpen(false);
    }

    if (bubble === null) {
        return null;
    }

    return (
        <div
            role="toolbar"
            aria-label={t("boardMeetings.richText.selectionToolbar")}
            style={{ top: bubble.top, left: bubble.left }}
            className={`bg-popover absolute z-20 flex -translate-x-1/2 flex-col items-center gap-1 rounded-md border p-1 shadow-md ${
                bubble.below ? "" : "-translate-y-full"
            }`}
        >
            <div className="flex items-center gap-0.5">
                <Tool
                    label={t("boardMeetings.richText.bold")}
                    icon={<IconBold />}
                    active={bubble.bold}
                    onClick={() =>
                        editor.dispatchCommand(FORMAT_TEXT_COMMAND, "bold")
                    }
                />
                <Tool
                    label={t("boardMeetings.richText.italic")}
                    icon={<IconItalic />}
                    active={bubble.italic}
                    onClick={() =>
                        editor.dispatchCommand(FORMAT_TEXT_COMMAND, "italic")
                    }
                />
                <Tool
                    label={t("boardMeetings.richText.underline")}
                    icon={<IconUnderline />}
                    active={bubble.underline}
                    onClick={() =>
                        editor.dispatchCommand(FORMAT_TEXT_COMMAND, "underline")
                    }
                />
                <ToolbarSeparator />
                <Tool
                    label={t("boardMeetings.richText.clearFormatting")}
                    icon={<IconClearFormatting />}
                    onClick={clearFormatting}
                />
                <Tool
                    label={t("boardMeetings.richText.link")}
                    icon={<IconLink />}
                    expanded={linkOpen}
                    onClick={() => setLinkOpen((open) => !open)}
                />
            </div>

            {linkOpen && (
                <div className="flex items-center gap-1">
                    <Input
                        value={linkUrl}
                        onChange={(event) => setLinkUrl(event.target.value)}
                        placeholder={t("boardMeetings.richText.linkPlaceholder")}
                        dir="ltr"
                        className="h-7 w-44"
                        onKeyDown={(event) => {
                            if (event.key === "Enter") {
                                event.preventDefault();
                                applyLink();
                            }
                        }}
                    />
                    <Button type="button" size="sm" className="h-7" onClick={applyLink}>
                        {t("boardMeetings.richText.linkApply")}
                    </Button>
                </div>
            )}
        </div>
    );
}
