import type { ReactNode } from "react";
import { Fragment } from "react";
import {
    flexRender,
    type ColumnFiltersState,
    type RowData,
    type StockFeatures,
    type Table as TanStackTable,
} from "@tanstack/react-table";
import type IconAlertTriangle from "@tabler/icons-react/icons/IconAlertTriangle";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { TableSkeleton } from "@/components/layout/table-skeleton";
import { PageLayout } from "@/components/layout/page-layout";
import { t } from "@/lib/i18n";
import { EmptyState } from "@/components/layout/empty-state";
import { ErrorSection } from "@/components/layout/error-section";
import { DataTablePagination } from "./pagination";
import { DataTableToolbar } from "./toolbar";
import { TableFilterBar } from "./table-filter-bar";
import { BulkActionsBar } from "./bulk-actions-bar";
import type { ListFilterFieldDef } from "./filter-query-adapter";
import type { DataTableToolbarAction } from "./toolbar-types";
import type { DataTableViewOption } from "./view-mode-switcher";

type Icon = typeof IconAlertTriangle;

type Meta = {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
} | undefined;

interface DataTablePageProps<TData extends RowData> {
    table: TanStackTable<StockFeatures, TData>;
    meta?: Meta;
    isLoading?: boolean;
    isError?: boolean;
    title: string;
    description?: string;
    totalLabel?: string;
    icon: Icon;
    header?: ReactNode;
    /** A pre-composed toolbar to render verbatim (replaces the built-in one). */
    toolbar?: ReactNode;
    /** Keep-alive flag: when true the page stays mounted while closed (used by sections). */
    embedded?: boolean;
    // Built-in search + filter bar (DataTablePage owns the toolbar):
    searchPlaceholder?: string;
    globalFilter?: string;
    onGlobalFilterChange?: (value: string) => void;
    /** "auto" debounces a commit while typing; "manual" waits for Enter or
     *  the search button. Defaults to "auto". */
    searchMode?: "auto" | "manual";
    columnFilters?: ColumnFiltersState;
    onColumnFiltersChange?: (updater: ColumnFiltersState | ((prev: ColumnFiltersState) => ColumnFiltersState)) => void;
    filterFields?: ListFilterFieldDef[];
    /** Descriptor-based actions: one source per table, rendered as desktop
     *  Buttons and mobile «بیشتر» menu items alike through the shared toolbar,
     *  with optional permission gating. DRY subscription — pages never
     *  hand-build per-view wiring. */
    actions?: DataTableToolbarAction[];
    /** Rarely-run structural commands (sync, purge). Rendered behind the
     *  shared «⚙ تنظیمات جدول» gear — desktop dropdown, mobile submenu —
     *  next to the column layout they change, not as top-level buttons. */
    settings?: DataTableToolbarAction[];
    /** Bulk commands over the rows the user has checked. Rendered in a
     *  floating bar while any page rows are selected; hidden (and the
     *  selection column's checkbox never introduced) when selection is off. */
    bulkActions?: DataTableToolbarAction[];
    emptyMessage?: string;
    emptyAction?: ReactNode;
    onRetry?: () => void;
    colSpan: number;
    expandedRowIds?: Record<string, boolean>;
    getExpandedRowId?: (row: TData) => string;
    renderExpandedRow?: (row: TData) => ReactNode;
    /** Alternative renderings of the same rows (D15). Two or more build the
     *  shared «حالت نمایش» switcher in the toolbar; `view` is the active mode
     *  and `onViewChange` moves it. Absent means the table is the only view. */
    views?: DataTableViewOption[];
    view?: string;
    onViewChange?: (mode: string) => void;
    /** Draws the body for a non-table `view` (card grid, month calendar, …).
     *  The page owns what each mode looks like; the shell owns the chrome. */
    renderView?: (mode: string) => ReactNode;
    /** Suppress the pagination footer: a view that pages a window of its own
     *  (a month calendar) does not want the table's page controls. */
    hidePagination?: boolean;
}

export function DataTablePage<TData extends RowData>({
    table,
    meta,
    isLoading = false,
    isError = false,
    title,
    description,
    totalLabel = t("dataTable.totalUnit"),
    icon: Icon,
    header,
    toolbar,
    embedded = false,
    searchPlaceholder,
    globalFilter,
    onGlobalFilterChange,
    searchMode,
    columnFilters,
    onColumnFiltersChange,
    filterFields,
    actions,
    settings,
    bulkActions,
    emptyMessage = t("dataTable.empty"),
    emptyAction,
    onRetry,
    colSpan,
    expandedRowIds,
    getExpandedRowId,
    renderExpandedRow,
    views,
    view = "table",
    onViewChange,
    renderView,
    hidePagination = false,
}: DataTablePageProps<TData>) {
    const composedToolbar =
        toolbar ??
        (searchPlaceholder || filterFields || settings || views ? (
            <div className="flex flex-wrap items-center gap-2">
                <DataTableToolbar
                    table={table}
                    searchPlaceholder={searchPlaceholder}
                    globalFilter={globalFilter}
                    onGlobalFilterChange={
                        onGlobalFilterChange as (value: string) => void
                    }
                    searchMode={searchMode}
                    actions={actions}
                    settings={settings}
                    views={views}
                    view={view}
                    onViewChange={onViewChange}
                    filterBar={
                        filterFields && columnFilters && onColumnFiltersChange ? (
                            <TableFilterBar
                                fields={filterFields}
                                columnFilters={columnFilters}
                                onColumnFiltersChange={onColumnFiltersChange}
                            />
                        ) : undefined
                    }
                />
            </div>
        ) : null);
    const selectedCount = bulkActions ? table.getSelectedRowModel().rows.length : 0;
    const useBulkBar = selectedCount > 0;

    // A non-table mode (card, calendar, …) is the page's body, not the
    // table's: the shared shell keeps the toolbar/loading/pagination and asks
    // the page to draw the active mode.
    const activeView = view ?? "table";
    const alternateBody = activeView !== "table" ? renderView : undefined;

    const tableBody = isLoading ? (
        <div className="p-4">
            <TableSkeleton />
        </div>
    ) : isError ? (
        <ErrorSection icon={Icon} onRetry={onRetry} />
    ) : (
        <>
            {/* Toolbar stays OUTSIDE the horizontal scroll container so
                filters never scroll away on mobile. */}
            {composedToolbar && (
                <div className="px-4 pt-3 pb-3">{composedToolbar}</div>
            )}
            {alternateBody ? (
                alternateBody(activeView)
            ) : (
            <div className="relative overflow-x-auto">
                <Table>
                    <TableHeader>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id} className="group/row">
                                {headerGroup.headers.map((headerCell) => (
                                    <TableHead
                                        key={headerCell.id}
                                        colSpan={headerCell.colSpan}
                                        className="group-hover/row:bg-muted group-data-[state=selected]/row:bg-muted"
                                    >
                                        {headerCell.isPlaceholder
                                            ? null
                                            : flexRender(
                                                  headerCell.column.columnDef
                                                      .header,
                                                  headerCell.getContext(),
                                              )}
                                    </TableHead>
                                ))}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row) => {
                                // Expansion state can be keyed by a domain id
                                // (stable across pages) or, by default, the
                                // table row index.
                                const expandedRowKey = getExpandedRowId
                                    ? getExpandedRowId(row.original)
                                    : row.id;
                                const isExpanded =
                                    expandedRowIds?.[expandedRowKey] ?? false;
                                const expandedContent =
                                    isExpanded && renderExpandedRow
                                        ? renderExpandedRow(row.original)
                                        : null;

                                return (
                                    <Fragment key={row.id}>
                                        <TableRow
                                            className="group/row"
                                            data-state={
                                                row.getIsSelected()
                                                    ? "selected"
                                                    : undefined
                                            }
                                        >
                                            {row.getVisibleCells().map((cell) => (
                                                <TableCell
                                                    key={cell.id}
                                                    className="bg-background group-hover/row:bg-muted group-data-[state=selected]/row:bg-muted"
                                                >
                                                    {flexRender(
                                                        cell.column.columnDef
                                                            .cell,
                                                        cell.getContext(),
                                                    )}
                                                </TableCell>
                                            ))}
                                        </TableRow>
                                        {expandedContent && (
                                            <TableRow>
                                                <TableCell
                                                    colSpan={colSpan}
                                                    className="bg-muted/50 p-0"
                                                >
                                                    {expandedContent}
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </Fragment>
                                );
                            })
                        ) : (
                            <TableRow>
                                <TableCell colSpan={colSpan} className="h-24 text-center">
                                    <EmptyState icon={Icon} message={emptyMessage}>
                                        {emptyAction}
                                    </EmptyState>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
                {/* The bulk bar ports itself to the viewport (fixed) inside
                    BulkActionsBar, so it stays visible over the whole page
                    while the card scrolls; the wrapper only gives it breathing
                    room before the pagination row below. */}
                {useBulkBar && (
                    <div className="px-4 pb-2">
                        <BulkActionsBar
                            count={selectedCount}
                            onClear={() => {
                                table.resetRowSelection();
                            }}
                            actions={bulkActions ?? []}
                        />
                    </div>
                )}
            </div>
            )}
        </>
    );

    if (embedded) {
        return (
            <section className="flex flex-col">
                {tableBody}
                {!isLoading && !isError && !hidePagination && (
                    <div className="mt-4 border-t pt-3">
                        <DataTablePagination table={table} meta={meta} />
                    </div>
                )}
            </section>
        );
    }

    return (
        <PageLayout>
            {header && (
                <div className="flex flex-wrap items-center justify-between gap-y-3">
                    {header}
                </div>
            )}

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Icon className="size-5" />
                        {title}
                    </CardTitle>
                    {description ?? (meta && (
                        <CardDescription>
                            {t("dataTable.totalSummary")} {meta.total.toLocaleString("fa-IR")} {totalLabel}
                        </CardDescription>
                    ))}
                </CardHeader>
                <CardContent className="p-0">
                    {tableBody}
                </CardContent>
                {!isLoading && !isError && !hidePagination && (
                    <div className="border-t px-4 py-3">
                        <DataTablePagination table={table} meta={meta} />
                    </div>
                )}
            </Card>
        </PageLayout>
    );
}
