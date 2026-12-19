import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import IconCalendarEvent from "@tabler/icons-react/icons/IconCalendarEvent";
import IconClipboardText from "@tabler/icons-react/icons/IconClipboardText";
import IconEye from "@tabler/icons-react/icons/IconEye";
import IconVersions from "@tabler/icons-react/icons/IconVersions";
import IconPhone from "@tabler/icons-react/icons/IconPhone";
import IconRefresh from "@tabler/icons-react/icons/IconRefresh";

import { DataTablePage } from "@/components/data-table/data-table-page";
import { RecordCard, RecordCardGrid } from "@/components/data-table/record-card";
import { TABLE_AND_CARD_VIEWS, useListView } from "@/components/data-table/list-view";
import { ListPageHeader } from "@/components/layout/list-page-header";
import { questionnaireBankColumns } from "@/features/questionnaire/columns";
import { fetchQuestionnaires } from "@/features/questionnaire/api";
import {
    EMPLOYMENT_TYPE_OPTIONS,
    GENDER_OPTIONS,
    MARITAL_STATUS_OPTIONS,
    YES_NO_OPTIONS,
} from "@/components/person-forms/constants";
import {
    QUESTIONNAIRE_STATUS_BADGE_VARIANTS,
    QUESTIONNAIRE_STATUS_LABELS,
    QUESTIONNAIRE_STATUS_OPTIONS,
} from "@/features/questionnaire/constants";
import {
    useDataTable,
    useDataTableUrlState,
} from "@/hooks/use-data-table-page";
import { toPersianDate } from "@/lib/date-format";
import { questionnaireKeys } from "@/lib/query-keys";
import { t } from "@/lib/i18n";

const route = getRouteApi("/protected/questionnaires");

export function QuestionnairesBankPage() {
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
                    columnId: "gender",
                    searchKey: "gender",
                    type: "string",
                },
                {
                    columnId: "marital_status",
                    searchKey: "marital_status",
                    type: "string",
                },
                {
                    columnId: "employment_type",
                    searchKey: "employment_type",
                    type: "string",
                },
                {
                    columnId: "currently_employed",
                    searchKey: "currently_employed",
                    type: "string",
                    serialize: (v) =>
                        v === "true" ? true : v === "false" ? false : undefined,
                    deserialize: (v) =>
                        typeof v === "boolean" ? (v ? "true" : "false") : v,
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

    const { ensurePageInRange } = url;
    const activeStatus = url.activeValue("status");
    const activeStatusNot = url.activeValue("status_not");
    const activeGender = url.activeValue("gender");
    const activeMaritalStatus = url.activeValue("marital_status");
    const activeEmploymentType = url.activeValue("employment_type");
    const activeCurrentlyEmployed = url.activeValue("currently_employed");
    const activeMobileVerified = url.activeValue("mobile_verified");
    const activeEmailVerified = url.activeValue("email_verified");
    const activeDateFrom = url.activeValue("date_from");
    const activeDateTo = url.activeValue("date_to");

    const { data, isLoading, isError, isFetching } = useQuery({
        queryKey: questionnaireKeys.list({
            page: url.pagination.pageIndex + 1,
            per_page: url.pagination.pageSize,
            sort: url.activeSort?.id,
            order: url.activeSort?.desc ? "desc" : "asc",
            filter: url.globalFilter,
            status: activeStatus,
            status_not: activeStatusNot,
            gender: activeGender,
            marital_status: activeMaritalStatus,
            employment_type: activeEmploymentType,
            currently_employed: activeCurrentlyEmployed,
            mobile_verified: activeMobileVerified,
            email_verified: activeEmailVerified,
            date_from: activeDateFrom,
            date_to: activeDateTo,
        }),
        queryFn: async () => {
            const { data: response } = await fetchQuestionnaires({
                page: url.pagination.pageIndex + 1,
                per_page: url.pagination.pageSize,
                sort: url.activeSort?.id,
                order: url.activeSort?.desc ? "desc" : "asc",
                filter: url.globalFilter || undefined,
                status: activeStatus || undefined,
                status_not: activeStatusNot || undefined,
                gender: activeGender || undefined,
                marital_status: activeMaritalStatus || undefined,
                employment_type: activeEmploymentType || undefined,
                currently_employed:
                    activeCurrentlyEmployed === "true"
                        ? true
                        : activeCurrentlyEmployed === "false"
                          ? false
                          : undefined,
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
        columns: questionnaireBankColumns,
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
            title={t("questionnaire.bank.listTitle")}
            totalLabel={t("questionnaire.bank.unit")}
            icon={IconClipboardText}
            header={
                <ListPageHeader
                    title={t("questionnaire.bank.heading")}
                    description={t("questionnaire.bank.headingDescription")}
                />
            }
            searchPlaceholder={t("questionnaire.bank.searchPlaceholder")}
            globalFilter={url.globalFilter}
            onGlobalFilterChange={url.onGlobalFilterChange}
            columnFilters={url.columnFilters}
            onColumnFiltersChange={url.onColumnFiltersChange}
            filterFields={[
                {
                    id: "status",
                    label: t("questionnaire.fields.status"),
                    type: "select",
                    options: QUESTIONNAIRE_STATUS_OPTIONS,
                    negatable: true,
                },
                {
                    id: "gender",
                    label: t("questionnaire.fields.gender"),
                    type: "select",
                    options: GENDER_OPTIONS,
                },
                {
                    id: "marital_status",
                    label: t("questionnaire.fields.maritalStatus"),
                    type: "select",
                    options: MARITAL_STATUS_OPTIONS,
                },
                {
                    id: "employment_type",
                    label: t("questionnaire.fields.employmentType"),
                    type: "select",
                    options: EMPLOYMENT_TYPE_OPTIONS,
                },
                {
                    id: "currently_employed",
                    label: t("questionnaire.bank.currentlyEmployedFilter"),
                    type: "select",
                    options: YES_NO_OPTIONS,
                },
                {
                    id: "mobile_verified",
                    label: t("questionnaire.bank.mobileVerified"),
                    type: "select",
                    options: YES_NO_OPTIONS,
                },
                {
                    id: "email_verified",
                    label: t("questionnaire.bank.emailVerified"),
                    type: "select",
                    options: YES_NO_OPTIONS,
                },
                {
                    id: "date_from",
                    label: t("questionnaire.fields.fromDate"),
                    type: "date",
                },
                {
                    id: "date_to",
                    label: t("questionnaire.fields.toDate"),
                    type: "date",
                },
            ]}
            actions={[
                {
                    id: "refresh",
                    label: t("questionnaire.bank.refresh"),
                    icon: IconRefresh,
                    onClick: () =>
                        queryClient.invalidateQueries({
                            queryKey: questionnaireKeys.all,
                        }),
                    disabled: isFetching,
                },
            ]}
            emptyAction={null}
            onRetry={() =>
                queryClient.invalidateQueries({
                    queryKey: questionnaireKeys.all,
                })
            }
            colSpan={questionnaireBankColumns.length}
            views={TABLE_AND_CARD_VIEWS}
            view={listView.view}
            onViewChange={listView.setView}
            renderView={(mode) =>
                mode === "card" ? (
                    <RecordCardGrid>
                        {tableData.map((questionnaire) => (
                            <RecordCard
                                key={questionnaire.id}
                                title={`${questionnaire.first_name} ${questionnaire.last_name}`}
                                subtitle={questionnaire.email || undefined}
                                icon={IconClipboardText}
                                link={{
                                    to: "/questionnaires/$id",
                                    params: {
                                        id: String(questionnaire.id),
                                    },
                                }}
                                badges={[
                                    {
                                        label:
                                            QUESTIONNAIRE_STATUS_LABELS[
                                                questionnaire.status
                                            ] ?? questionnaire.status,
                                        tone: QUESTIONNAIRE_STATUS_BADGE_VARIANTS[
                                            questionnaire.status
                                        ],
                                    },
                                ]}
                                actions={[
                                    {
                                        icon: <IconEye className="size-4" />,
                                        label: t("questionnaire.fields.view"),
                                        href: `/questionnaires/${questionnaire.id}`,
                                    },
                                ]}
                                items={[
                                    {
                                        icon: IconPhone,
                                        label: questionnaire.mobile,
                                    },
                                    {
                                        icon: IconVersions,
                                        label: t("questionnaire.fields.versionBadge", { n: questionnaire.version.toLocaleString("fa-IR") }),
                                    },
                                    {
                                        icon: IconCalendarEvent,
                                        label: toPersianDate(
                                            questionnaire.created_at,
                                        ),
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