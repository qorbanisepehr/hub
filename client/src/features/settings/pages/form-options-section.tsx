import { useState } from "react";
import type { ColumnDef, Row, StockFeatures } from "@tanstack/react-table";
import IconListDetails from "@tabler/icons-react/icons/IconListDetails";
import IconPencil from "@tabler/icons-react/icons/IconPencil";
import IconPlus from "@tabler/icons-react/icons/IconPlus";
import IconRefresh from "@tabler/icons-react/icons/IconRefresh";

import { ActiveBadge } from "@/components/shared/active-badge";
import { DataTablePage } from "@/components/data-table/data-table-page";
import { RecordCard, RecordCardGrid } from "@/components/data-table/record-card";
import { TABLE_AND_CARD_VIEWS, useListView } from "@/components/data-table/list-view";
import IconHash from "@tabler/icons-react/icons/IconHash";
import IconListNumbers from "@tabler/icons-react/icons/IconListNumbers";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import { Switch } from "@/components/ui/switch";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    useDataTable,
    useDataTableUrlState,
} from "@/hooks/use-data-table-page";
import { usePermission } from "@/features/auth/components/permission-guard";
import { groupDisplayName } from "@/features/form-options/groups";
import { useAdminFormOptionGroups, useAdminFormOptions, useFormOptionsAdmin } from "@/features/form-options/hooks/use-form-options";
import type { FormOption } from "@/features/form-options/types";
import { getRouteApi } from "@tanstack/react-router";
import { PERMISSIONS } from "@/lib/permissions";
import { t } from "@/lib/i18n";

const formOptionsRoute = getRouteApi("/protected/settings/form-options");
import { OptionEditorDialog } from "./option-editor-dialog";
import {
    emptyForm,
    formFromOption,
    type OptionFormState,
    type OptionFormActions,
} from "./form-option-form-state";
import {
    buildUpdatePayload,
    saveDisabled,
} from "./form-option-form-state";

export function FormOptionsSection() {
    const canManage = usePermission([PERMISSIONS.FORM_OPTIONS_MANAGE]);
    const admin = useFormOptionsAdmin();

    const search = formOptionsRoute.useSearch();
    const navigate = formOptionsRoute.useNavigate();

    const selectedGroup = (search as { group?: string | undefined }).group ?? "";

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<FormOption | null>(null);
    const [form, setForm] = useState<OptionFormState>(emptyForm(0));

    const listView = useListView({ search, navigate });

    const url = useDataTableUrlState({
        search: search as unknown as Record<string, unknown>,
        navigate,
        urlState: {
            pagination: { pageKey: "page", pageSizeKey: "per_page" },
            sorting: { sortKey: "sort", orderKey: "order" },
            globalFilter: { enabled: true, key: "filter" },
        },
    });

    const { data: groups = [], isLoading: groupsLoading } =
        useAdminFormOptionGroups();
    const { data, isLoading, isError, refetch, isFetching } =
        useAdminFormOptions(
            selectedGroup || undefined,
            url.pagination.pageIndex + 1,
            url.pagination.pageSize,
            url.globalFilter || undefined,
            url.activeSort?.id,
            url.activeSort?.desc ? "desc" : "asc",
        );

    const rows = data?.data ?? [];
    const meta = data?.meta;
    const activeGroup = groups.find((g) => g.group === selectedGroup);

    const formActions: OptionFormActions = {
        patch: (patch) => setForm((f) => ({ ...f, ...patch })),
    };

    const openCreate = () => {
        if (!selectedGroup) return;
        const nextSortOrder =
            rows.reduce((max, o) => Math.max(max, o.sort_order), 0) + 1;
        setEditing(null);
        setForm(emptyForm(nextSortOrder));
        setDialogOpen(true);
    };

    const openEdit = (option: FormOption) => {
        setEditing(option);
        setForm(formFromOption(option));
        setDialogOpen(true);
    };

    const handleSave = () => {
        const payload = buildUpdatePayload(form);
        if (editing) {
            admin.update.mutate({ id: editing.id, data: payload });
        } else {
            admin.create.mutate({
                group: selectedGroup,
                value: form.value.trim(),
                ...payload,
            });
        }
        setDialogOpen(false);
    };

    const groupLabel = selectedGroup
        ? groupDisplayName(selectedGroup, activeGroup?.label ?? undefined)
        : "";

    const columns: ColumnDef<StockFeatures, FormOption>[] = [
        {
            accessorKey: "label",
            header: t("formOptions.columns.label"),
            cell: ({ row }: { row: Row<StockFeatures, FormOption> }) => (
                <span className="font-medium">{row.original.label}</span>
            ),
        },
        {
            accessorKey: "value",
            header: t("formOptions.columns.value"),
            cell: ({ row }: { row: Row<StockFeatures, FormOption> }) => (
                <span dir="ltr" className="text-muted-foreground">
                    {row.original.value}
                </span>
            ),
        },
        {
            accessorKey: "parent_value",
            header: t("formOptions.columns.parent"),
            enableSorting: false,
            cell: ({ row }: { row: Row<StockFeatures, FormOption> }) => (
                <span className="text-muted-foreground">
                    {row.original.parent_value || <span>—</span>}
                </span>
            ),
        },
        {
            accessorKey: "meta",
            header: t("formOptions.columns.meta"),
            enableSorting: false,
            cell: ({ row }: { row: Row<StockFeatures, FormOption> }) => (
                <span
                    dir="ltr"
                    className="block max-w-[14rem] truncate text-muted-foreground"
                    title={
                        row.original.meta
                            ? JSON.stringify(row.original.meta)
                            : undefined
                    }
                >
                    {row.original.meta
                        ? JSON.stringify(row.original.meta)
                        : "—"}
                </span>
            ),
        },
        {
            accessorKey: "sort_order",
            header: t("formOptions.columns.sortOrder"),
            cell: ({ row }: { row: Row<StockFeatures, FormOption> }) => (
                <span className="flex justify-center">
                    {row.original.sort_order}
                </span>
            ),
        },
        {
            accessorKey: "is_active",
            header: t("formOptions.columns.active"),
            enableSorting: false,
            cell: ({ row }: { row: Row<StockFeatures, FormOption> }) =>
                canManage ? (
                    <div className="flex justify-center">
                        <Switch
                            size="sm"
                            checked={row.original.is_active}
                            onCheckedChange={() =>
                                admin.toggle.mutate(row.original.id)
                            }
                            disabled={admin.toggle.isPending}
                        />
                    </div>
                ) : (
                    <div className="flex justify-center">
                        <ActiveBadge isActive={row.original.is_active} />
                    </div>
                ),
        },
        ...(canManage
            ? [
                  {
                      id: "actions",
                      header: "",
                      enableSorting: false,
                      cell: ({
                          row,
                      }: {
                          row: Row<StockFeatures, FormOption>;
                      }) => (
                          <div className="flex items-center gap-1">
                              <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => openEdit(row.original)}
                              >
                                  <IconPencil className="size-4" />
                              </Button>
                              <ConfirmDeleteButton
                                  iconOnly
                                  onConfirm={() =>
                                      admin.remove.mutate(row.original.id)
                                  }
                                  isPending={admin.remove.isPending}
                              />
                          </div>
                      ),
                  } satisfies ColumnDef<StockFeatures, FormOption>,
              ]
            : []),
    ];

    const table = useDataTable({
        columns,
        data: rows,
        meta,
        url,
    });

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <IconListDetails className="size-5" />
                    {t("formOptions.title")}
                </CardTitle>
                <CardDescription>
                    {t("formOptions.description")}
                </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                <div className="flex flex-wrap items-center justify-end gap-3 px-4 pt-4">
                    <Select
                        value={selectedGroup || null}
                        onValueChange={(value: string | null) => {
                            if (!value) return;
                            navigate({
                                search: (prev) => ({
                                    ...prev,
                                    group: value,
                                    page: undefined,
                                }),
                            });
                        }}
                        itemToStringLabel={(val) =>
                            groupDisplayName(
                                val as string,
                                groups.find((g) => g.group === val)?.label ??
                                    undefined,
                            )
                        }
                    >
                        <SelectTrigger className="w-full sm:w-64">
                            <SelectValue
                                placeholder={
                                    groupsLoading
                                        ? t("common.loadingEllipsis")
                                        : t("formOptions.selectGroup")
                                }
                            />
                        </SelectTrigger>
                        <SelectContent>
                            {groups.map((group) => (
                                <SelectItem
                                    key={group.group}
                                    value={group.group}
                                >
                                    {groupDisplayName(
                                        group.group,
                                        group.label ?? undefined,
                                    )}
                                    ({group.count.toLocaleString("fa-IR")})
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {canManage && (
                        <Button
                            type="button"
                            onClick={openCreate}
                            disabled={
                                !selectedGroup || admin.create.isPending
                            }
                        >
                            <IconPlus className="size-4" />
                            {t("formOptions.addOption")}
                        </Button>
                    )}
                </div>

                <DataTablePage
                    table={table}
                    meta={meta}
                    isLoading={isLoading}
                    isError={isError}
                    title=""
                    icon={IconListDetails}
                    embedded
                    searchPlaceholder={t("formOptions.searchPlaceholder")}
                    globalFilter={url.globalFilter}
                    onGlobalFilterChange={url.onGlobalFilterChange}
                    filterFields={[
                        {
                            id: "is_active",
                            label: t("formOptions.statusFilter"),
                            type: "select",
                            options: [
                                {
                                    label: t("formOptions.activeOption"),
                                    value: "1",
                                },
                                {
                                    label: t("formOptions.inactiveOption"),
                                    value: "0",
                                },
                            ],
                            negatable: true,
                        },
                    ]}
                    actions={[
                        {
                            id: "refresh",
                            label: t("formOptions.refresh"),
                            icon: IconRefresh,
                            onClick: () => refetch(),
                            disabled: isFetching,
                        },
                    ]}
                    columnFilters={url.columnFilters}
                    onColumnFiltersChange={url.onColumnFiltersChange}
                    onRetry={() => refetch()}
                    colSpan={columns.length}
                    emptyMessage={t("formOptions.emptyMessage")}
                    views={TABLE_AND_CARD_VIEWS}
                    view={listView.view}
                    onViewChange={listView.setView}
                    renderView={(mode) =>
                        mode === "card" ? (
                            <RecordCardGrid>
                                {rows.map((option) => (
                                    <RecordCard
                                        key={option.id}
                                        title={option.label}
                                        subtitle={
                                            <span dir="ltr">
                                                {option.value}
                                            </span>
                                        }
                                        icon={IconListDetails}
                                        badges={[
                                            {
                                                label: option.is_active
                                                    ? t("formOptions.activeOption")
                                                    : t("formOptions.inactiveOption"),
                                                tone: option.is_active
                                                    ? "success"
                                                    : "secondary",
                                            },
                                        ]}
                                        items={[
                                            {
                                                icon: IconHash,
                                                label: option.group,
                                            },
                                            {
                                                icon: IconListNumbers,
                                                label: t(
                                                    "formOptions.sortOrderItem",
                                                    {
                                                        n: option.sort_order.toLocaleString(
                                                            "fa-IR",
                                                        ),
                                                    },
                                                ),
                                            },
                                        ]}
                                        actions={[
                                            {
                                                icon: (
                                                    <IconPencil className="size-4" />
                                                ),
                                                label: t("common.edit"),
                                                onClick: () =>
                                                    openEdit(option),
                                                permission:
                                                    PERMISSIONS.FORM_OPTIONS_MANAGE,
                                            },
                                            {
                                                type: "confirm-delete",
                                                label: t(
                                                    "formOptions.deleteAction",
                                                ),
                                                message: t(
                                                    "formOptions.deleteMessage",
                                                    { label: option.label },
                                                ),
                                                onConfirm: () =>
                                                    admin.remove.mutate(
                                                        option.id,
                                                    ),
                                                isPending:
                                                    admin.remove.isPending,
                                                permission:
                                                    PERMISSIONS.FORM_OPTIONS_MANAGE,
                                            },
                                        ]}
                                    />
                                ))}
                            </RecordCardGrid>
                        ) : null
                    }
                />
            </CardContent>

            <OptionEditorDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                editing={editing}
                groupLabel={groupLabel}
                selectedGroup={selectedGroup}
                form={form}
                actions={formActions}
                saveDisabled={saveDisabled(editing !== null, form)}
                isPending={admin.create.isPending || admin.update.isPending}
                onSave={handleSave}
            />
        </Card>
    );
}
