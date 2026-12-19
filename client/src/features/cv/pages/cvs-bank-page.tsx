import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import IconCalendarEvent from "@tabler/icons-react/icons/IconCalendarEvent";
import IconDownload from "@tabler/icons-react/icons/IconDownload";
import IconEye from "@tabler/icons-react/icons/IconEye";
import IconFileCv from "@tabler/icons-react/icons/IconFileCv";
import IconVersions from "@tabler/icons-react/icons/IconVersions";
import IconPhone from "@tabler/icons-react/icons/IconPhone";
import IconRefresh from "@tabler/icons-react/icons/IconRefresh";

import { DataTablePage } from "@/components/data-table/data-table-page";
import { RecordCard, RecordCardGrid } from "@/components/data-table/record-card";
import { TABLE_AND_CARD_VIEWS, useListView } from "@/components/data-table/list-view";
import { ListPageHeader } from "@/components/layout/list-page-header";
import { fetchCvBank } from "@/features/cv/api";
import { cvBankColumns } from "@/features/cv/columns";
import {
    CV_STATUS_BADGE_VARIANTS,
    CV_STATUS_LABELS,
    CV_STATUS_OPTIONS,
    YES_NO_OPTIONS,
} from "@/features/cv/constants";
import {
    useDataTable,
    useDataTableUrlState,
} from "@/hooks/use-data-table-page";
import { t } from "@/lib/i18n";
import { toPersianDate } from "@/lib/date-format";
import { cvKeys } from "@/lib/query-keys";

const route = getRouteApi("/protected/cvs");

export function CvsBankPage() {
    const queryClient = useQueryClient();
    const search = route.useSearch();
    const navigate = route.useNavigate();

    const listView = useListView({ search, navigate });

    const url = useDataTableUrlState({
        search: search as unknown as Record<string, unknown>,
        navigate,
        urlState: {
            columnFilters: [
                {
                    columnId: "status",
                    searchKey: "status",
                    type: "string",
                },
                {
                    columnId: "status_not",
                    searchKey: "status_not",
                    type: "string",
                },
                {
                    columnId: "mobile_verified",
                    searchKey: "mobile_verified",
                    type: "string",
                    serialize: (v) =>
                        v === "true" ? true : v === "false" ? false : undefined,
                    deserialize: (v) =>
                        typeof v === "boolean" ? (v ? "true" : "false") : v,
                },
                {
                    columnId: "email_verified",
                    searchKey: "email_verified",
                    type: "string",
                    serialize: (v) =>
                        v === "true" ? true : v === "false" ? false : undefined,
                    deserialize: (v) =>
                        typeof v === "boolean" ? (v ? "true" : "false") : v,
                },
                {
                    columnId: "date_from",
                    searchKey: "date_from",
                    type: "string",
                },
                {
                    columnId: "date_to",
                    searchKey: "date_to",
                    type: "string",
                },
            ],
        },
    });

    const activeStatus = url.activeValue("status");
    const activeStatusNot = url.activeValue("status_not");
    const activeMobileVerified = url.activeValue("mobile_verified");
    const activeEmailVerified = url.activeValue("email_verified");
    const activeDateFrom = url.activeValue("date_from");
    const activeDateTo = url.activeValue("date_to");
    const { ensurePageInRange } = url;

    const { data, isLoading, isError, isFetching } = useQuery({
        queryKey: cvKeys.bank({
            page: url.pagination.pageIndex + 1,
            per_page: url.pagination.pageSize,
            sort: url.activeSort?.id,
            order: url.activeSort?.desc ? "desc" : "asc",
            filter: url.globalFilter,
            status: activeStatus,
            status_not: activeStatusNot,
            mobile_verified: activeMobileVerified,
            email_verified: activeEmailVerified,
            date_from: activeDateFrom,
            date_to: activeDateTo,
        }),
        queryFn: async () => {
            const { data: response } = await fetchCvBank({
                page: url.pagination.pageIndex + 1,
                per_page: url.pagination.pageSize,
                sort: url.activeSort?.id,
                order: url.activeSort?.desc ? "desc" : "asc",
                filter: url.globalFilter || undefined,
                status: activeStatus || undefined,
                status_not: activeStatusNot || undefined,
                mobile_verified:
                    activeMobileVerified === "true"
                        ? true
                        : activeMobileVerified === "false"
                          ? false
                          : undefined,
                email_verified:
                    activeEmailVerified === "true"
                        ? true
                        : activeEmailVerified === "false"
                          ? false
                          : undefined,
                date_from: activeDateFrom || undefined,
                date_to: activeDateTo || undefined,
            });
            return response;
        },
    });

    const tableData = data?.data ?? [];
    const meta = data?.meta;

    const table = useDataTable({
        columns: cvBankColumns,
        data: tableData,
        meta,
        url,
    });

    useEffect(() => {
        if (!isLoading && meta) {
            ensurePageInRange(table.getPageCount());
        }
    }, [table, ensurePageInRange, isLoading, meta]);

    return (
        <DataTablePage
            table={table}
            meta={meta}
            isLoading={isLoading}
            isError={isError}
            title={t("cv.bank.listTitle")}
            totalLabel={t("cv.bank.unit")}
            icon={IconFileCv}
            header={
                <ListPageHeader
                    title={t("cv.bank.heading")}
                    description={t("cv.bank.headingDescription")}
                />
            }
            searchPlaceholder={t("cv.bank.searchPlaceholder")}
            globalFilter={url.globalFilter}
            onGlobalFilterChange={url.onGlobalFilterChange}
            columnFilters={url.columnFilters}
            onColumnFiltersChange={url.onColumnFiltersChange}
            filterFields={[
                {
                    id: "status",
                    label: t("cv.fields.status"),
                    type: "select",
                    options: CV_STATUS_OPTIONS,
                    negatable: true,
                },
                {
                    id: "mobile_verified",
                    label: t("cv.bank.mobileVerified"),
                    type: "select",
                    options: YES_NO_OPTIONS,
                },
                {
                    id: "email_verified",
                    label: t("cv.bank.emailVerified"),
                    type: "select",
                    options: YES_NO_OPTIONS,
                },
                {
                    id: "date_from",
                    label: t("cv.fields.fromDate"),
                    type: "date",
                },
                {
                    id: "date_to",
                    label: t("cv.fields.toDate"),
                    type: "date",
                },
            ]}
            actions={[
                {
                    id: "refresh",
                    label: t("cv.actions.refresh"),
                    icon: IconRefresh,
                    onClick: () =>
                        queryClient.invalidateQueries({
                            queryKey: cvKeys.all,
                        }),
                    disabled: isFetching,
                },
            ]}
            emptyAction={null}
            onRetry={() =>
                queryClient.invalidateQueries({ queryKey: cvKeys.all })
            }
            colSpan={cvBankColumns.length}
            views={TABLE_AND_CARD_VIEWS}
            view={listView.view}
            onViewChange={listView.setView}
            renderView={(mode) =>
                mode === "card" ? (
                    <RecordCardGrid>
                        {tableData.map((cv) => (
                            <RecordCard
                                key={cv.id}
                                title={`${cv.first_name} ${cv.last_name}`}
                                subtitle={cv.email ?? undefined}
                                icon={IconFileCv}
                                link={{
                                    to: "/cvs/$id",
                                    params: { id: String(cv.id) },
                                }}
                                badges={[
                                    {
                                        label:
                                            CV_STATUS_LABELS[cv.status] ??
                                            cv.status,
                                        tone: CV_STATUS_BADGE_VARIANTS[cv.status],
                                    },
                                ]}
                                actions={[
                                    {
                                        icon: <IconEye className="size-4" />,
                                        label: t("cv.actions.view"),
                                        href: `/cvs/${cv.id}`,
                                    },
                                    ...(cv.resume_document?.download_url
                                        ? [
                                              {
                                                  icon: (
                                                      <IconDownload className="size-4" />
                                                  ),
                                                  label: t("cv.actions.downloadResume"),
                                                  href: cv.resume_document
                                                      .download_url,
                                                  external: true,
                                              },
                                          ]
                                        : []),
                                ]}
                                items={[
                                    { icon: IconPhone, label: cv.mobile },
                                    {
                                        icon: IconVersions,
                                        label: t("cv.fields.versionBadge", {
                                            n: cv.version.toLocaleString("fa-IR"),
                                        }),
                                    },
                                    {
                                        icon: IconCalendarEvent,
                                        label: toPersianDate(cv.created_at),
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
