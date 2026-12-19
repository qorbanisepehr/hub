import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import IconBuildingBank from "@tabler/icons-react/icons/IconBuildingBank";
import IconInbox from "@tabler/icons-react/icons/IconInbox";
import IconRefresh from "@tabler/icons-react/icons/IconRefresh";
import IconSend from "@tabler/icons-react/icons/IconSend";
import IconTag from "@tabler/icons-react/icons/IconTag";

import { DataTablePage } from "@/components/data-table/data-table-page";
import type { RowAction } from "@/components/shared/row-actions";
import { RecordCard, RecordCardGrid } from "@/components/data-table/record-card";
import { TABLE_AND_CARD_VIEWS, useListView } from "@/components/data-table/list-view";
import { ListPageHeader } from "@/components/layout/list-page-header";
import { Badge } from "@/components/ui/badge";
import { t } from "@/lib/i18n";
import {
    useDataTable,
    useDataTableUrlState,
} from "@/hooks/use-data-table-page";
import type { TableColumnFilterConfig } from "@/hooks/use-table-url-state";
import { reportingKeys } from "@/lib/query-keys";
import {
    ALL_SOURCES,
    DOCUMENT_TYPES,
    STATUS_CONFIG,
    documentTypeLabel,
    sourceLabel,
    statusIcon,
    statusLabel,
} from "../constants";
import { unifiedInboxColumns } from "../columns";
import { useUnifiedInbox } from "../hooks";
import type {
    UnifiedInboxListParams,
    UnifiedInboxListResponse,
} from "../types";

const route = getRouteApi("/protected/reports/unified-inbox");

const COLUMN_FILTERS: TableColumnFilterConfig[] = [
    { columnId: "source", searchKey: "source", type: "string" },
    { columnId: "source_not", searchKey: "source_not", type: "string" },
    { columnId: "type", searchKey: "type", type: "string" },
    { columnId: "type_not", searchKey: "type_not", type: "string" },
    { columnId: "status", searchKey: "status", type: "string" },
    { columnId: "status_not", searchKey: "status_not", type: "string" },
    { columnId: "date_from", searchKey: "date_from", type: "string" },
    { columnId: "date_to", searchKey: "date_to", type: "string" },
];

const STATUS_OPTIONS = Object.entries(STATUS_CONFIG).map(([value, config]) => ({
    value,
    label: config.label,
}));

/** Per-source partial-failure warnings (§36) next to the page title. */
function SourceWarnings({
    warnings,
}: {
    warnings: UnifiedInboxListResponse["warnings"];
}) {
    if (warnings.length === 0) return null;

    return (
        <div className="flex flex-wrap items-center gap-2">
            {warnings.map((warning) => (
                <Badge
                    key={`${warning.source ?? "source"}-${warning.code ?? "warning"}`}
                    variant="warning"
                >
                    {warning.source
                        ? t("reporting.sourceUnavailable", {
                              source: sourceLabel(warning.source),
                          })
                        : t("reporting.sourceWarning")}
                </Badge>
            ))}
        </div>
    );
}

export function UnifiedInboxPage() {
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

    const params: UnifiedInboxListParams = {
        page: url.pagination.pageIndex + 1,
        per_page: url.pagination.pageSize,
        sort: url.activeSort?.id,
        order: url.activeSort?.desc ? "desc" : "asc",
        filter: url.globalFilter || undefined,
        source: url.activeValue("source"),
        source_not: url.activeValue("source_not") || undefined,
        type: url.activeValue("type"),
        type_not: url.activeValue("type_not") || undefined,
        status: url.activeValue("status"),
        status_not: url.activeValue("status_not") || undefined,
        date_from: url.activeValue("date_from") || undefined,
        date_to: url.activeValue("date_to") || undefined,
    };

    const { data, isLoading, isError, isFetching } = useUnifiedInbox(params);

    const meta = data?.meta;

    const table = useDataTable({
        columns: unifiedInboxColumns,
        data: data?.data ?? [],
        meta,
        url,
    });

    // URL may hold a page beyond the last one (e.g. after a filter narrows
    // the list); the shared hook pulls it back into range post-load.
    useEffect(() => {
        if (!isLoading && meta) {
            ensurePageInRange(table.getPageCount());
        }
    }, [table, ensurePageInRange, isLoading, meta]);

    const refresh = () =>
        queryClient.invalidateQueries({ queryKey: reportingKeys.all });

    return (
        <DataTablePage
            table={table}
            meta={meta}
            isLoading={isLoading}
            isError={isError}
            title={t("reporting.cartableTitle")}
            totalLabel={t("reporting.itemUnit")}
            icon={IconInbox}
            header={
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <ListPageHeader
                        title={t("reporting.cartableTitle")}
                        description={t("reporting.cartableDescription")}
                    />
                    <SourceWarnings warnings={data?.warnings ?? []} />
                </div>
            }
            searchPlaceholder={t("reporting.cartableSearchPlaceholder")}
            globalFilter={url.globalFilter}
            onGlobalFilterChange={url.onGlobalFilterChange}
            columnFilters={url.columnFilters}
            onColumnFiltersChange={url.onColumnFiltersChange}
            filterFields={[
                {
                    id: "source",
                    label: t("reporting.fields.source"),
                    type: "select",
                    options: ALL_SOURCES.map((key) => ({
                        value: key,
                        label: sourceLabel(key),
                    })),
                    negatable: true,
                },
                {
                    id: "type",
                    label: t("reporting.fields.documentType"),
                    type: "select",
                    options: DOCUMENT_TYPES.map((key) => ({
                        value: key,
                        label: documentTypeLabel(key),
                    })),
                    negatable: true,
                },
                {
                    id: "status",
                    label: t("reporting.fields.status"),
                    type: "select",
                    options: STATUS_OPTIONS,
                    negatable: true,
                },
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
            emptyMessage={t("reporting.cartableEmpty")}
            onRetry={refresh}
            colSpan={unifiedInboxColumns.length}
            views={TABLE_AND_CARD_VIEWS}
            view={listView.view}
            onViewChange={listView.setView}
            renderView={(mode) =>
                mode === "card" ? (
                    <RecordCardGrid>
                        {(data?.data ?? []).map((item) => (
                            <RecordCard
                                key={item.external_reference}
                                title={item.title}
                                subtitle={
                                    item.sender.display_name ||
                                    item.sender.external_name ||
                                    undefined
                                }
                                icon={statusIcon(item.status)}
                                badges={[
                                    {
                                        label: statusLabel(item.status),
                                        tone:
                                            STATUS_CONFIG[item.status]
                                                ?.variant ?? "secondary",
                                    },
                                    {
                                        label: sourceLabel(item.source),
                                        tone: "outline",
                                    },
                                ]}
                                items={[
                                    {
                                        icon: IconTag,
                                        label: documentTypeLabel(
                                            item.document_type,
                                        ),
                                    },
                                    {
                                        icon: IconBuildingBank,
                                        label: String(item.document_number),
                                    },
                                ]}
                                actions={
                                    item.external_url
                                        ? ([
                                              {
                                                  icon: (
                                                      <IconSend className="size-4" />
                                                  ),
                                                  label: t("reporting.viewAtSource"),
                                                  onClick: () => {
                                                      if (item.external_url) {
                                                          window.open(
                                                              item.external_url,
                                                              "_blank",
                                                              "noopener,noreferrer",
                                                          );
                                                      }
                                                  },
                                              },
                                          ] satisfies RowAction[])
                                        : undefined
                                }
                            />
                        ))}
                    </RecordCardGrid>
                ) : null
            }
        />
    );
}
