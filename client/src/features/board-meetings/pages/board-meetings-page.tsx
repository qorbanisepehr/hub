import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { usePermission } from "@/features/auth/hooks/use-permission";
import IconCalendarMonth from "@tabler/icons-react/icons/IconCalendarMonth";
import IconCalendarPlus from "@tabler/icons-react/icons/IconCalendarPlus";
import IconCalendarStats from "@tabler/icons-react/icons/IconCalendarStats";
import IconDownload from "@tabler/icons-react/icons/IconDownload";
import IconFileZip from "@tabler/icons-react/icons/IconFileZip";
import IconLayoutGrid from "@tabler/icons-react/icons/IconLayoutGrid";
import IconRefresh from "@tabler/icons-react/icons/IconRefresh";
import IconRobot from "@tabler/icons-react/icons/IconRobot";
import IconRotate from "@tabler/icons-react/icons/IconRotate";
import IconTable from "@tabler/icons-react/icons/IconTable";

import { DataTablePage } from "@/components/data-table/data-table-page";
import { dataTableSelectColumn } from "@/components/data-table/select-column";
import type { DataTableViewOption } from "@/components/data-table/view-mode-switcher";
import { ListPageHeader } from "@/components/layout/list-page-header";
import { ExportDialog, type ExportFormat, type ExportPresentation } from "@/components/shared/export-dialog";
import {
    useDataTable,
    useDataTableUrlState,
} from "@/hooks/use-data-table-page";
import type { TableColumnFilterConfig } from "@/hooks/use-table-url-state";
import { boardMeetingKeys } from "@/lib/query-keys";
import { PERMISSIONS } from "@/lib/permissions";
import {
    EXPORT_MIME_TYPES,
    exportDateStamp,
    saveBlobResponse,
} from "@/lib/download";
import { useTagOptions } from "@/features/tags/hooks";
import {
    jalaliMonthBounds,
    todayJalaliMonth,
    type JalaliMonth,
} from "@/lib/jalali";
import { exportBoardMeetings } from "../api";
import type { RowSelectionState } from "@tanstack/react-table";

import { Button } from "@/components/ui/button";
import { boardMeetingColumns } from "../columns";
import { BundleDialog } from "../components/bundle-dialog";
import { BulkSummaryDialog } from "../components/bulk-summary-dialog";
import { MeetingCreateDialog } from "../components/meeting-create-dialog";
import { SummaryBatchBanner } from "../components/summary-batch-banner";
import { activityOfSubject, useAgentActivity } from "@/lib/realtime/run-activity";
import { t } from "@/lib/i18n";
import {
    MeetingCalendar,
    type CalendarSpan,
} from "../components/meeting-calendar";
import { MeetingCard } from "../components/meeting-card";
import { useBoardMeetings, useBoardMeetingExportFields, useSyncBoardMeetings } from "../hooks";
import type { BoardMeetingDto, BoardMeetingListParams } from "../types";

/** A month calendar fetches the month at once, not one page of it. */
const CALENDAR_PER_PAGE = 200;

const route = getRouteApi("/protected/board-meetings");

const COLUMN_FILTERS: TableColumnFilterConfig[] = [
    { columnId: "date_from", searchKey: "date_from", type: "string" },
    { columnId: "date_to", searchKey: "date_to", type: "string" },
    { columnId: "tags", searchKey: "tags", type: "array" },
];

/**
 * Board meetings list: the shared DataTablePage with URL-driven state.
 * The date window rides the audit-style `date_from`/`date_to` filters
 * (Gregorian from the client, Jalali dates shown).
 *
 * The registry sync sits behind the toolbar's settings gear, not next to
 * «تازه‌سازی»: it reaches out to the source and rewrites registry
 * columns, so it does not belong in the everyday read rhythm. Export is a
 * first-class action — it honors the same filters the list shows.
 */
export function BoardMeetingsPage() {
    const queryClient = useQueryClient();
    const search = route.useSearch();
    const navigate = route.useNavigate();

    // Which rendering of the same rows is active (D15). URL-driven like the
    // rest of the list state; the calendar view is the only one that needs a
    // month of its own, so it also owns that month locally.
    const view = search.view ?? "table";
    const isCalendarView = view === "calendar";
    const [calendarMonth, setCalendarMonth] =
        useState<JalaliMonth>(todayJalaliMonth);
    // The calendar renders one month or the whole year. The span lives here
    // rather than in the calendar so the fetch below can widen with it.
    const [calendarSpan, setCalendarSpan] = useState<CalendarSpan>("year");
    const calendarBounds = useMemo(
        () => jalaliMonthBounds(calendarMonth),
        [calendarMonth],
    );

    const [isExportOpen, setIsExportOpen] = useState(false);
    const [isBundleOpen, setIsBundleOpen] = useState(false);
    const [isBulkOpen, setIsBulkOpen] = useState(false);
    const [isCreateOpen, setIsCreateOpen] = useState(false);

    // Whether the bundle may include the meetings' own files. The dialog uses it
    // to disable that checkbox rather than offering it and letting the server
    // refuse — a checkbox that always fails is worse than one that cannot be
    // ticked.
    const canDownloadDocuments = usePermission(
        PERMISSIONS.BOARD_MEETING_DOCUMENTS_DOWNLOAD,
    );

    // Filing a meeting by hand is the update capability wearing its other
    // hat: the row is born human-owned, so who may start one is who may
    // curate one. Asked once here for the empty state; the toolbar's
    // action descriptor gates itself with the same permission.
    const canCreate = usePermission(PERMISSIONS.BOARD_MEETING_UPDATE);

    /**
     * Row selection for the table's checkboxes (§15 steps 4–7). Id-keyed
     * through `getRowId` so a tick survives paginating away and back, and
     * cleared when the visible result set changes shape — ids ticked under
     * one filter mix must not be counted under another.
     */
    const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

    /**
     * Which meetings the summary dialog is preset to, when it was opened
     * from the selection bar. `undefined` means the filter-driven picker
     * (the settings-gear entry) that chooses its own candidates.
     *
     * The preset carries ids, not a scope, and the dialog asks the server what
     * each one would need — a first summary, a replacement, or nothing. The
     * table can see which meetings are ticked and nothing about their
     * summaries, so deciding that here would be a second, blind opinion.
     */
    const [bulkPreset, setBulkPreset] = useState<number[] | undefined>(
        undefined,
    );

    /**
     * The bundle's scope. `undefined` is "everything under the current filter";
     * an array is "these rows". Same shape and same meaning as `bulkPreset`
     * above — the two dialogs answer the same question, so they are asked it
     * the same way.
     */
    const [bundlePreset, setBundlePreset] = useState<number[] | undefined>(
        undefined,
    );

    /**
     * Which scope the filter-driven summary dialog is open in: false writes a
     * first summary for meetings that have none, true replaces the summary of
     * a meeting that already has one. Set on every open, so it never carries
     * over between the two entries. The preset face ignores it — its scope is
     * the per-row answer the server returns.
     */
    const [bulkRegenerate, setBulkRegenerate] = useState(false);

    const url = useDataTableUrlState({
        search: search as unknown as Record<string, unknown>,
        navigate,
        urlState: {
            columnFilters: COLUMN_FILTERS,
        },
    });

    const { ensurePageInRange } = url;

    // AND-filter slugs (A16): every selected tag must be on the meeting.
    const tagSlugsFilter = url.columnFilters.find((f) => f.id === "tags");
    const tagsFilterValues = Array.isArray(tagSlugsFilter?.value)
        ? (tagSlugsFilter.value as string[])
        : [];

    // The calendar reads a whole month (or year) at once, keyed off the span
    // in view rather than the paged window; the table and card views share the
    // URL-driven page. Tags/search still scope it.
    const params: BoardMeetingListParams = isCalendarView
        ? {
              page: 1,
              per_page: CALENDAR_PER_PAGE,
              sort: "held_on",
              order: "asc",
              filter: url.globalFilter || undefined,
              tags: tagsFilterValues.length > 0 ? tagsFilterValues : undefined,
              // The year view spans twelve months. The endpoint already
              // filters by Jalali year, so ask for the year directly instead
              // of a date window the server would only narrow again.
              ...(calendarSpan === "year"
                  ? { jalali_year: String(calendarMonth.year) }
                  : {
                        date_from: calendarBounds.from,
                        date_to: calendarBounds.to,
                    }),
          }
        : {
              page: url.pagination.pageIndex + 1,
              per_page: url.pagination.pageSize,
              sort: url.activeSort?.id,
              order: url.activeSort?.desc ? "desc" : "asc",
              filter: url.globalFilter || undefined,
              tags: tagsFilterValues.length > 0 ? tagsFilterValues : undefined,
              date_from: url.activeValue("date_from") || undefined,
              date_to: url.activeValue("date_to") || undefined,
          };

    const { data, isLoading, isError, isFetching } = useBoardMeetings(params);

    // Which of these meetings have a summary run under way, for the card view.
    // The table asks the same question from inside its column, because a
    // column has to work wherever the table is rendered; the card is only ever
    // drawn from here, so it takes the answer as a prop.
    const liveActivity = useAgentActivity();

    const meta = data?.meta;

    // The selection checkbox leads the row; identities come from the row's
    // own `id`, so selection keys do not move with the server's pages.
    const columns = useMemo(
        () => [
            dataTableSelectColumn<BoardMeetingDto>(),
            ...boardMeetingColumns,
        ],
        [],
    );

    const table = useDataTable({
        columns,
        data: data?.data ?? [],
        meta,
        url,
        enableRowSelection: true,
        rowSelection,
        onRowSelectionChange: setRowSelection,
        getRowId: (row) => String(row.id),
    });

    // URL may hold a page beyond the last one; pull it back into range. The
    // calendar pages a month of its own, so it leaves the URL page alone.
    useEffect(() => {
        if (!isCalendarView && !isLoading && meta) {
            ensurePageInRange(table.getPageCount());
        }
    }, [table, ensurePageInRange, isLoading, meta, isCalendarView]);

    const { data: tagOptions } = useTagOptions(undefined);

    const { data: exportFields, isLoading: exportFieldsLoading } =
        useBoardMeetingExportFields(isExportOpen);

    const refresh = () =>
        queryClient.invalidateQueries({ queryKey: boardMeetingKeys.all });

    const sync = useSyncBoardMeetings();

    const activeDateFrom = url.activeValue("date_from");
    const activeDateTo = url.activeValue("date_to");

    // Clear the selection when filters or sorting change: the ticked ids
    // were chosen from one result set, and carrying them into another would
    // make the bar's count a claim about rows nobody can see. Pagination is
    // deliberately not in the signature — paging WITHIN the same filters is
    // the same result set, only seen through a window.
    const selectionScope = [
        url.globalFilter ?? "",
        tagsFilterValues.join(","),
        activeDateFrom ?? "",
        activeDateTo ?? "",
        url.activeSort?.id ?? "",
        url.activeSort?.desc ? "desc" : "asc",
    ].join("|");

    // Clear the selection when filters or sorting change: the ticked ids
    // were chosen from one result set, and carrying them into another would
    // make the bar's count a claim about rows nobody can see. Pagination is
    // deliberately not in the signature — paging WITHIN the same filters is
    // the same result set, only seen through a window. The ref comparison
    // names the scope string as a read dependency (not a magic trigger), so
    // the reset fires exactly when the result set changes; nothing can be
    // ticked before mount, so skipping the initial run is safe.
    const lastSelectionScopeRef = useRef(selectionScope);

    useEffect(() => {
        if (lastSelectionScopeRef.current === selectionScope) return;
        lastSelectionScopeRef.current = selectionScope;
        setRowSelection({});
    }, [selectionScope]);

    const selectedIds = Object.keys(rowSelection)
        .filter((id) => rowSelection[id])
        .map(Number);

    const activeTagNames = tagOptions
        ?.filter((tag) => tagsFilterValues.includes(tag.slug))
        .map((tag) => tag.name);

    const exportFilterSummary = [
        url.globalFilter
            ? t("boardMeetings.list.filterSummary.search", {
                  value: url.globalFilter,
              })
            : null,
        activeDateFrom
            ? t("boardMeetings.list.filterSummary.dateFrom", {
                  value: activeDateFrom,
              })
            : null,
        activeDateTo
            ? t("boardMeetings.list.filterSummary.dateTo", {
                  value: activeDateTo,
              })
            : null,
        activeTagNames && activeTagNames.length > 0
            ? t("boardMeetings.list.filterSummary.tags", {
                  value: activeTagNames.join("، "),
              })
            : null,
    ].filter((item): item is string => item !== null);

    const handleExport = async ({
        fields,
        format,
        presentation,
    }: {
        fields: string[];
        format: ExportFormat;
        presentation: ExportPresentation;
    }) => {
        const response = await exportBoardMeetings({
            fields,
            format,
            tags: tagsFilterValues.length > 0 ? tagsFilterValues : undefined,
            date_from: activeDateFrom || undefined,
            date_to: activeDateTo || undefined,
            filter: url.globalFilter || undefined,
            presentation,
        });

        saveBlobResponse(
            response,
            `board-meetings-${exportDateStamp()}.${format}`,
            EXPORT_MIME_TYPES[format],
        );
    };

    // The shared switcher's options (D15): same rows, three renderings. The
    // page owns what each mode draws (`renderView`); the shell owns the chrome.
    const views: DataTableViewOption[] = useMemo(
        () => [
            { mode: "table", label: t("boardMeetings.list.viewModes.table"), icon: IconTable },
            { mode: "card", label: t("boardMeetings.list.viewModes.card"), icon: IconLayoutGrid },
            { mode: "calendar", label: t("boardMeetings.list.viewModes.calendar"), icon: IconCalendarMonth },
        ],
        [],
    );

    return (
        <>
            <DataTablePage
                table={table}
                meta={meta}
                isLoading={isLoading}
                isError={isError}
                colSpan={boardMeetingColumns.length + 1}
                onRetry={refresh}
                title={t("boardMeetings.list.title")}
                totalLabel={t("boardMeetings.list.totalUnit")}
                icon={IconCalendarStats}
                header={
                    <div className="flex flex-col gap-3">
                        <ListPageHeader
                            title={t("boardMeetings.list.title")}
                            description={t("boardMeetings.list.description")}
                        />
                        <SummaryBatchBanner />
                    </div>
                }
                searchPlaceholder={t("boardMeetings.list.searchPlaceholder")}
                globalFilter={url.globalFilter}
                onGlobalFilterChange={url.onGlobalFilterChange}
                // The empty state also renders when a filter emptied the
                // list, not only when the registry itself is empty — so the
                // offer stays neutral (file a meeting by hand) rather than
                // claiming to be «the first» one. Same action as the
                // toolbar's, in the place a person with no rows is
                // actually looking.
                emptyAction={
                    canCreate ? (
                        <Button
                            variant="link"
                            className="mt-2"
                            onClick={() => setIsCreateOpen(true)}
                        >
                            {t("boardMeetings.create.emptyAction")}
                        </Button>
                    ) : null
                }
                columnFilters={url.columnFilters}
                onColumnFiltersChange={url.onColumnFiltersChange}
                filterFields={[
                    {
                        id: "tags",
                        label: t("boardMeetings.tags.label"),
                        type: "multiselect",
                        options: (tagOptions ?? []).map((tag) => ({
                            value: tag.slug,
                            label: tag.name,
                        })),
                    },
                    {
                        id: "date_from",
                        label: t("boardMeetings.list.filters.dateFrom"),
                        type: "date",
                    },
                    {
                        id: "date_to",
                        label: t("boardMeetings.list.filters.dateTo"),
                        type: "date",
                    },
                ]}
                actions={[
                    {
                        // Filing a meeting by hand (table 7.2) — a first-class
                        // toolbar action, not a settings-gear entry: it is the
                        // everyday answer to "the source never had this
                        // meeting", and on the update permission because a
                        // manual row is born human-owned — the same
                        // capability that curates one starts one.
                        id: "create",
                        label: t("boardMeetings.list.actions.create"),
                        icon: IconCalendarPlus,
                        onClick: () => setIsCreateOpen(true),
                        permission: PERMISSIONS.BOARD_MEETING_UPDATE,
                    },
                    {
                        id: "export",
                        label: t("boardMeetings.list.actions.export"),
                        icon: IconDownload,
                        onClick: () => setIsExportOpen(true),
                        permission: PERMISSIONS.BOARD_MEETING_EXPORT,
                    },
                    {
                        // A different thing from «خروجی» above, and named so:
                        // that one flattens the registry into a table, this one
                        // packs each meeting as its own sheet - plus its files.
                        // Two export buttons that both said "export" would make
                        // the difference something nobody could discover.
                        id: "bundle",
                        label: t("boardMeetings.list.actions.bundle"),
                        icon: IconFileZip,
                        // No preset, so this stays "everything under the
                        // current filter". The ticked-rows version lives in the
                        // bulk bar, exactly as it does for the summary run:
                        // two scopes, two buttons, each labelled for what it
                        // covers — rather than one button whose meaning flips
                        // with invisible state.
                        onClick: () => {
                            setBundlePreset(undefined);
                            setIsBundleOpen(true);
                        },
                        permission: PERMISSIONS.BOARD_MEETING_EXPORT,
                    },
                    {
                        id: "refresh",
                        label: t("boardMeetings.list.actions.refresh"),
                        icon: IconRefresh,
                        onClick: refresh,
                        disabled: isFetching,
                    },
                ]}
                settings={[
                    {
                        id: "sync",
                        label: t("boardMeetings.list.actions.sync"),
                        icon: IconRotate,
                        onClick: () => sync.mutate(),
                        disabled: sync.isPending,
                        permission: PERMISSIONS.BOARD_MEETING_SYNC,
                    },
                    {
                        // Next to the sync rather than beside «تازه‌سازی»: it is
                        // the same shape of command — it acts on the registry,
                        // not on the rows on screen, and it is slow.
                        id: "summary-bulk",
                        label: t("boardMeetings.list.actions.generateMissing"),
                        icon: IconRobot,
                        onClick: () => {
                            setBulkRegenerate(false);
                            setBulkPreset(undefined);
                            setIsBulkOpen(true);
                        },
                        permission: PERMISSIONS.BOARD_MEETING_SYNC,
                    },
                    {
                        // The other half of the same feature: the meetings that
                        // already have a summary, for a run that replaces it. A
                        // separate entry rather than a toggle inside the dialog,
                        // because which set you are choosing from is the
                        // decision that made you open the dialog at all.
                        id: "summary-regenerate",
                        label: t("boardMeetings.list.actions.regenerate"),
                        icon: IconRefresh,
                        onClick: () => {
                            setBulkRegenerate(true);
                            setBulkPreset(undefined);
                            setIsBulkOpen(true);
                        },
                        permission: PERMISSIONS.BOARD_MEETING_SYNC,
                    },
                ]}
                bulkActions={[
                    {
                        // The checked-rows path of the same feature. One entry
                        // for both kinds: the ticked rows may hold meetings that
                        // have no summary and meetings that have one, and the
                        // dialog tells them apart and asks about the second
                        // kind per row. A second button here would ask the
                        // person to sort the selection by a fact the table does
                        // not show.
                        id: "summary-selected",
                        label: t("boardMeetings.list.actions.summarizeSelected"),
                        icon: IconRobot,
                        onClick: () => {
                            setBulkRegenerate(false);
                            setBulkPreset(selectedIds);
                            setIsBulkOpen(true);
                        },
                        permission: PERMISSIONS.BOARD_MEETING_SYNC,
                    },
                    {
                        // The same dialog, pointed at the ticked rows. Packing a
                        // registry's worth when the person asked for five is
                        // exactly the surprise a selection exists to prevent, so
                        // the scoped path gets its own button rather than a
                        // second opinion about which scope was meant.
                        id: "bundle-selected",
                        label: t("boardMeetings.list.actions.bundleSelected"),
                        icon: IconFileZip,
                        onClick: () => {
                            setBundlePreset(selectedIds);
                            setIsBundleOpen(true);
                        },
                        permission: PERMISSIONS.BOARD_MEETING_EXPORT,
                    },
                ]}
                hidePagination={isCalendarView}
                view={view}
                views={views}
                onViewChange={(mode) => {
                    void navigate({
                        search: (prev) => ({
                            ...prev,
                            view:
                                mode === "table"
                                    ? undefined
                                    : (mode as "card" | "calendar"),
                        }),
                    });
                }}
                renderView={(mode) => {
                    if (mode === "card") {
                        return (
                            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
                                {(data?.data ?? []).map((meeting) => (
                                    <MeetingCard
                                        key={meeting.id}
                                        meeting={meeting}
                                        activity={
                                            activityOfSubject(
                                                liveActivity,
                                                "board-meeting",
                                                meeting.id,
                                            ) ?? undefined
                                        }
                                    />
                                ))}
                            </div>
                        );
                    }

                    if (mode === "calendar") {
                        return (
                            <div className="p-4">
                                <MeetingCalendar
                                    month={calendarMonth}
                                    onMonthChange={setCalendarMonth}
                                    span={calendarSpan}
                                    onSpanChange={setCalendarSpan}
                                    meetings={data?.data ?? []}
                                />
                            </div>
                        );
                    }

                    return null;
                }}
            />

            <MeetingCreateDialog
                open={isCreateOpen}
                onOpenChange={setIsCreateOpen}
            />

            <BulkSummaryDialog
                open={isBulkOpen}
                onOpenChange={(open) => {
                    if (!open) {
                        setBulkPreset(undefined);
                    }
                    setIsBulkOpen(open);
                }}
                params={params}
                presetMeetingIds={bulkPreset}
                regenerate={bulkRegenerate}
                // A queued batch is the same state change the selection stood
                // for, so the checkboxes empty with it.
                onQueued={() => setRowSelection({})}
            />

            <BundleDialog
                open={isBundleOpen}
                onOpenChange={(open) => {
                    setIsBundleOpen(open);

                    // Dropped on close, not just on submit: abandoning the
                    // dialog means the next open must not silently inherit the
                    // last scope the page happened to be in.
                    if (!open) {
                        setBundlePreset(undefined);
                    }
                }}
                presetMeetingIds={bundlePreset}
                // The rows have been acted on, so leaving them ticked would
                // invite the same bundle twice. Cleared for a queued build too,
                // since the selection has already done its job by then.
                onComplete={() => setRowSelection({})}
                canDownloadDocuments={canDownloadDocuments}
            />

            <ExportDialog
                open={isExportOpen}
                onOpenChange={setIsExportOpen}
                title={t("boardMeetings.list.export.title")}
                description={t("boardMeetings.list.export.description")}
                fields={exportFields ?? []}
                fieldsLoading={exportFieldsLoading}
                formats={[
                    { value: "xlsx", label: t("export.formatXlsx") },
                    { value: "csv", label: t("export.formatCsv") },
                    { value: "pdf", label: t("boardMeetings.list.export.formatPdf") },
                    { value: "docx", label: t("boardMeetings.list.export.formatDocx") },
                ]}
                activeFilters={exportFilterSummary}
                showPresentation
                showDetailSheets
                onExport={handleExport}
                successMessage={t("boardMeetings.list.export.success")}
            />
        </>
    );
}
