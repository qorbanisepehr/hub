import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import IconCalendarStats from "@tabler/icons-react/icons/IconCalendarStats";
import IconClock from "@tabler/icons-react/icons/IconClock";
import IconLogin2 from "@tabler/icons-react/icons/IconLogin2";
import IconLogout2 from "@tabler/icons-react/icons/IconLogout2";
import IconRefresh from "@tabler/icons-react/icons/IconRefresh";
import IconUser from "@tabler/icons-react/icons/IconUser";

import { DataTablePage } from "@/components/data-table/data-table-page";
import { RecordCard, RecordCardGrid } from "@/components/data-table/record-card";
import { TABLE_AND_CARD_VIEWS, useListView } from "@/components/data-table/list-view";
import { ListPageHeader } from "@/components/layout/list-page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { Link } from "@tanstack/react-router";
import {
    useDataTable,
    useDataTableUrlState,
} from "@/hooks/use-data-table-page";
import type { TableColumnFilterConfig } from "@/hooks/use-table-url-state";
import { reportingKeys } from "@/lib/query-keys";
import { attendanceColumns } from "../attendance-columns";
import { toPersianDate, toPersianTime } from "@/lib/date-format";
import { useAttendanceReport } from "../hooks";
import type { AttendanceListParams } from "../types";

const route = getRouteApi("/protected/reports/attendance");

const COLUMN_FILTERS: TableColumnFilterConfig[] = [
    { columnId: "date_from", searchKey: "date_from", type: "string" },
    { columnId: "date_to", searchKey: "date_to", type: "string" },
];

const FRESHNESS_LABELS: Record<string, string> = {
    live: t("reporting.freshness.live"),
    cached: t("reporting.freshness.cached"),
    snapshot: t("reporting.freshness.snapshot"),
    synchronized: t("reporting.freshness.synchronized"),
};

/** Local-time `yyyy-MM-dd` (matches what DatePicker emits). */
function localIso(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

/** Default window start: the last 7 days before `todayIso` (pure). */
export function defaultFrom(todayIso: string): string {
    const date = new Date(`${todayIso}T00:00:00`);
    date.setDate(date.getDate() - 6);
    return localIso(date);
}

/** Freshness badge beside the title (live = success). */
export function FreshnessBadge({ freshness }: { freshness: string }) {
    return (
        <Badge variant={freshness === "live" ? "success" : "secondary"}>
            <IconCalendarStats className="size-3" />
            {FRESHNESS_LABELS[freshness] ?? freshness}
        </Badge>
    );
}

export function AttendanceReportPage() {
    const queryClient = useQueryClient();
    const search = route.useSearch();
    const navigate = route.useNavigate();

    const listView = useListView({ search, navigate });

    const url = useDataTableUrlState({
        search: search as unknown as Record<string, unknown>,
        navigate,
        urlState: {
            columnFilters: COLUMN_FILTERS,
        },
    });

    const { ensurePageInRange } = url;

    // "Today" is read once per mount: reading the clock during render is
    // impure (results would drift between renders), and the default window
    // is only a fallback until the URL carries one.
    const [todayIso] = useState(() => localIso(new Date()));

    // The window is required (historical report): when the URL carries no
    // window yet, default to the last 7 days. The FilterBar's Jalali
    // date pickers write straight into the URL state.
    const dateFrom = url.activeValue("date_from") ?? defaultFrom(todayIso);
    const dateTo = url.activeValue("date_to") ?? todayIso;

    const params: AttendanceListParams = {
        date_from: dateFrom,
        date_to: dateTo,
        page: url.pagination.pageIndex + 1,
        per_page: url.pagination.pageSize,
        sort: url.activeSort?.id,
        order: url.activeSort?.desc ? "desc" : "asc",
        filter: url.globalFilter || undefined,
    };

    const { data, isLoading, isError, isFetching } = useAttendanceReport(params);

    const meta = data?.meta;

    const table = useDataTable({
        columns: attendanceColumns,
        data: data?.data ?? [],
        meta,
        url,
    });

    // URL may hold a page beyond the last one (e.g. after the window
    // narrows); the shared hook pulls it back into range post-load.
    useEffect(() => {
        if (!isLoading && meta) {
            ensurePageInRange(table.getPageCount());
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [table, ensurePageInRange, isLoading, meta]);

    const refresh = () =>
        queryClient.invalidateQueries({ queryKey: reportingKeys.all });

    const noLinkedEmployee =
        !isLoading &&
        !isError &&
        data !== undefined &&
        data.metadata.reason === "no_linked_employee";

    return (
        <DataTablePage
            table={table}
            meta={meta}
            isLoading={isLoading}
            isError={isError}
            title={t("reporting.attendanceTitle")}
            totalLabel={t("reporting.dayUnit")}
            icon={IconCalendarStats}
            header={
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <ListPageHeader
                        title={t("reporting.attendanceTitle")}
                        description={t("reporting.attendanceDescription")}
                    />
                    {data && (
                        <FreshnessBadge freshness={String(data.freshness)} />
                    )}
                </div>
            }
            searchPlaceholder={t("reporting.attendanceSearchPlaceholder")}
            globalFilter={url.globalFilter}
            onGlobalFilterChange={url.onGlobalFilterChange}
            columnFilters={url.columnFilters}
            onColumnFiltersChange={url.onColumnFiltersChange}
            filterFields={[
                { id: "date_from", label: t("reporting.fromDate"), type: "date" },
                { id: "date_to", label: t("reporting.toDate"), type: "date" },
            ]}
            actions={[
                {
                    id: "refresh",
                    label: t("reporting.refresh"),
                    icon: IconRefresh,
                    onClick: refresh,
                    disabled: isFetching,
                },
            ]}
            emptyMessage={t("reporting.attendanceEmpty")}
            emptyAction={
                noLinkedEmployee ? (
                    <Button
                        variant="link"
                        className="mt-2"
                        nativeButton={false}
                        render={<Link to="/profile" />}
                    >
                        {t("reporting.noLinkedEmployee")}
                    </Button>
                ) : undefined
            }
            onRetry={refresh}
            colSpan={attendanceColumns.length}
            views={TABLE_AND_CARD_VIEWS}
            view={listView.view}
            onViewChange={listView.setView}
            renderView={(mode) =>
                mode === "card" ? (
                    <RecordCardGrid>
                        {(data?.data ?? []).map((record) => (
                            <RecordCard
                                key={`${record.employee_identifier}-${record.date}`}
                                title={record.employee_identifier}
                                icon={IconUser}
                                badges={[
                                    {
                                        label: toPersianDate(record.date),
                                        tone: "outline",
                                    },
                                ]}
                                items={[
                                    {
                                        icon: IconLogin2,
                                        label: t("reporting.entryAt", {
                                            time: toPersianTime(
                                                record.entry_at,
                                            ),
                                        }),
                                    },
                                    {
                                        icon: IconLogout2,
                                        label: t("reporting.exitAt", {
                                            time: toPersianTime(
                                                record.exit_at,
                                            ),
                                        }),
                                    },
                                    {
                                        icon: IconClock,
                                        label: record.worked_minutes
                                            ? `${Math.floor(record.worked_minutes / 60).toLocaleString("fa-IR")}:${String(record.worked_minutes % 60).padStart(2, "0")}`
                                            : t("reporting.noWorkedTime"),
                                    },
                                ]}
                            />
                        ))}
                    </RecordCardGrid>
                ) : null
            }
        />
    );
}
