import {
    useEffect,
    useRef,
    useState,
    type PointerEvent as ReactPointerEvent,
} from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
    $getNodeByKey,
    $getSelection,
    $isRangeSelection,
} from "lexical";
import {
    $deleteTableColumnAtSelection,
    $deleteTableRowAtSelection,
    $getTableCellNodeFromLexicalNode,
    $getTableNodeFromLexicalNodeOrThrow,
    $insertTableColumnAtSelection,
    $insertTableRowAtSelection,
    $isTableCellNode,
    $isTableNode,
    $isTableRowNode,
    $setTableRowIsHeader,
} from "@lexical/table";
import {
    IconColumnInsertLeft,
    IconColumnInsertRight,
    IconColumnRemove,
    IconRowInsertBottom,
    IconRowInsertTop,
    IconRowRemove,
    IconTableOptions,
} from "@tabler/icons-react";

import { t } from "@/lib/i18n";
import { Tool, ToolbarSeparator } from "./rich-text-tool";

/**
 * The contextual row that appears while the caret is inside a table. Row and
 * column operations only make sense against a cell, so the buttons live next to
 * the table instead of cluttering the main toolbar.
 */
export function TableContextTools() {
    const [editor] = useLexicalComposerContext();
    const [inTable, setInTable] = useState(false);
    const [headerRow, setHeaderRow] = useState(false);

    useEffect(
        () =>
            editor.registerUpdateListener(({ editorState }) => {
                editorState.read(() => {
                    const selection = $getSelection();

                    if (!$isRangeSelection(selection)) {
                        setInTable(false);

                        return;
                    }

                    const cell = $getTableCellNodeFromLexicalNode(
                        selection.anchor.getNode(),
                    );

                    setInTable(cell !== null);

                    if (cell === null) {
                        return;
                    }

                    const table = $getTableNodeFromLexicalNodeOrThrow(cell);
                    const firstRow = table.getFirstChild();
                    const firstCell = $isTableRowNode(firstRow)
                        ? firstRow.getFirstChild()
                        : null;

                    setHeaderRow(
                        $isTableCellNode(firstCell) && firstCell.hasHeader(),
                    );
                });
            }),
        [editor],
    );

    function run(command: () => void) {
        editor.update(command);
    }

    function toggleHeaderSeed() {
        run(() => {
            const selection = $getSelection();

            if (!$isRangeSelection(selection)) {
                return;
            }

            const cell = $getTableCellNodeFromLexicalNode(
                selection.anchor.getNode(),
            );

            if (cell === null) {
                return;
            }

            const table = $getTableNodeFromLexicalNodeOrThrow(cell);
            const firstRow = table.getFirstChild();

            if (!$isTableRowNode(firstRow)) {
                return;
            }

            const firstCell = firstRow.getFirstChild();
            const next = !($isTableCellNode(firstCell) && firstCell.hasHeader());

            $setTableRowIsHeader(table, 0, next);
        });
    }

    if (!inTable) {
        return null;
    }

    return (
        <div className="flex flex-wrap items-center gap-1 border-b px-1.5 py-1">
            <span className="text-muted-foreground px-1 text-xs">
                {t("boardMeetings.richText.tableTools")}
            </span>
            <Tool
                label={t("boardMeetings.richText.rowAbove")}
                icon={<IconRowInsertTop />}
                onClick={() => run(() => $insertTableRowAtSelection(false))}
            />
            <Tool
                label={t("boardMeetings.richText.rowBelow")}
                icon={<IconRowInsertBottom />}
                onClick={() => run(() => $insertTableRowAtSelection(true))}
            />
            <Tool
                label={t("boardMeetings.richText.columnBefore")}
                icon={<IconColumnInsertLeft />}
                onClick={() => run(() => $insertTableColumnAtSelection(false))}
            />
            <Tool
                label={t("boardMeetings.richText.columnAfter")}
                icon={<IconColumnInsertRight />}
                onClick={() => run(() => $insertTableColumnAtSelection(true))}
            />
            <ToolbarSeparator />
            <Tool
                label={t("boardMeetings.richText.deleteRow")}
                icon={<IconRowRemove />}
                onClick={() => run(() => $deleteTableRowAtSelection())}
            />
            <Tool
                label={t("boardMeetings.richText.deleteColumn")}
                icon={<IconColumnRemove />}
                onClick={() => run(() => $deleteTableColumnAtSelection())}
            />
            <ToolbarSeparator />
            <Tool
                label={t("boardMeetings.richText.tableHeaderRow")}
                icon={<IconTableOptions />}
                active={headerRow}
                onClick={toggleHeaderSeed}
            />
        </div>
    );
}

type ResizeHandlers = {
    cursor: "col-resize" | null;
    onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
    onPointerLeave: () => void;
    onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
};

/**
 * Column resizing by dragging the edge between two cells. The live preview
 * edits the `<col>` elements directly; the committed widths go into the
 * Lexical `TableNode` on release, so loader and codec see one source of truth.
 */
function boundaryCell(
    event: ReactPointerEvent<HTMLDivElement>,
): HTMLTableCellElement | null {
    const target = event.target as HTMLElement | null;
    const cell = target?.closest<HTMLTableCellElement>("td, th");

    if (!cell) {
        return null;
    }

    const rect = cell.getBoundingClientRect();
    const rtl = getComputedStyle(cell).direction === "rtl";
    const edge = rtl ? rect.left : rect.right;

    return Math.abs(event.clientX - edge) <= 5 ? cell : null;
}

export function useTableColumnResize(): ResizeHandlers {
    const [editor] = useLexicalComposerContext();
    const [cursor, setCursor] = useState<"col-resize" | null>(null);
    const drag = useRef<{ cleanup: () => void } | null>(null);

    useEffect(() => () => drag.current?.cleanup(), []);

    function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
        if (drag.current !== null) {
            return;
        }

        setCursor(boundaryCell(event) ? "col-resize" : null);
    }

    function onPointerLeave() {
        if (drag.current === null) {
            setCursor(null);
        }
    }

    function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
        if (event.button !== 0) {
            return;
        }

        const cell = boundaryCell(event);

        if (cell === null) {
            return;
        }

        const tableDom = cell.closest("table");

        if (tableDom === null) {
            return;
        }

        const tableKey = editor.getEditorState().read(() => {
            const selection = $getSelection();

            if (!$isRangeSelection(selection)) {
                return null;
            }

            const cellNode = $getTableCellNodeFromLexicalNode(
                selection.anchor.getNode(),
            );

            if (cellNode === null) {
                return null;
            }

            const tableNode = $getTableNodeFromLexicalNodeOrThrow(cellNode);
            const key = tableNode.getKey();

            return editor.getElementByKey(key) === tableDom ? key : null;
        });

        if (tableKey === null) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        const row = cell.parentElement;
        const cells = row
            ? Array.from(row.children).filter(
                  (node): node is HTMLTableCellElement =>
                      node instanceof HTMLTableCellElement,
              )
            : [];

        const colIndex = cells.indexOf(cell);

        if (colIndex < 0) {
            return;
        }

        const startWidths = cells.map((item) =>
            Math.max(1, Math.round(item.getBoundingClientRect().width)),
        );
        const startWidth = startWidths[colIndex];
        const startX = event.clientX;
        const rtl = getComputedStyle(cell).direction === "rtl";

        let colgroup = tableDom.querySelector(":scope > colgroup");
        let cols = colgroup
            ? (Array.from(colgroup.children) as HTMLElement[])
            : [];

        if (colgroup === null || cols.length !== startWidths.length) {
            colgroup?.remove();
            const fresh = document.createElement("colgroup");

            startWidths.forEach((width) => {
                const col = document.createElement("col");
                col.style.width = `${width}px`;
                fresh.appendChild(col);
            });
            tableDom.insertBefore(fresh, tableDom.firstChild);
            cols = Array.from(fresh.children) as HTMLElement[];
        }

        const move = (pop: PointerEvent) => {
            const delta = rtl ? startX - pop.clientX : pop.clientX - startX;
            const next = Math.min(5000, Math.max(40, Math.round(startWidth + delta)));
            cols[colIndex].style.width = `${next}px`;
        };

        const cleanup = () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", onUp);
            drag.current = null;
            setCursor(null);
        };

        const onUp = () => {
            const widths = cols.map((col, index) => {
                const value = Number.parseFloat(col.style.width);

                return Number.isFinite(value)
                    ? Math.round(value)
                    : startWidths[index];
            });

            cleanup();
            editor.update(() => {
                const node = $getNodeByKey(tableKey);

                if ($isTableNode(node)) {
                    node.setColWidths(widths);
                }
            });
        };

        drag.current = { cleanup };
        setCursor("col-resize");
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", onUp);
    }

    return { cursor, onPointerMove, onPointerLeave, onPointerDown };
}
