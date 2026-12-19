import { useEffect, useMemo, useRef, useState } from "react";
import { getRouteApi } from "@tanstack/react-router";
import { toast } from "sonner";
import type {
    ColumnDef,
    Row,
    RowSelectionState,
    StockFeatures,
} from "@tanstack/react-table";
import IconGitMerge from "@tabler/icons-react/icons/IconGitMerge";
import IconHash from "@tabler/icons-react/icons/IconHash";
import IconHistory from "@tabler/icons-react/icons/IconHistory";
import IconPencil from "@tabler/icons-react/icons/IconPencil";
import IconPlus from "@tabler/icons-react/icons/IconPlus";
import IconRefresh from "@tabler/icons-react/icons/IconRefresh";
import IconTag from "@tabler/icons-react/icons/IconTag";

import { DataTablePage } from "@/components/data-table/data-table-page";
import { RecordCard, RecordCardGrid } from "@/components/data-table/record-card";
import { TABLE_AND_CARD_VIEWS, useListView } from "@/components/data-table/list-view";
import { dataTableSelectColumn } from "@/components/data-table/select-column";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import {
    useDataTable,
    useDataTableUrlState,
} from "@/hooks/use-data-table-page";
import { usePermission } from "@/features/auth/components/permission-guard";
import { TagMergeDialog } from "../components/tag-merge-dialog";
import { TagMergeAskDialog } from "../components/tag-merge-ask-dialog";
import { ManualTagMergeDialog } from "../components/manual-tag-merge-dialog";
import { TagMergePendingAlert } from "../components/tag-merge-pending-alert";
import { TagEditorDialog } from "../components/tag-editor-dialog";
import { TagMergeHistoryDialog } from "../components/tag-merge-history-dialog";
import { useManualTagMerge } from "../hooks/use-manual-tag-merge";
import { useSmartTagMerge } from "../hooks/use-smart-tag-merge";
import {
    useDeleteTag,
    useTagOptions,
    useTags,
} from "../hooks";
import type { TagDto } from "../types";
import { PERMISSIONS } from "@/lib/permissions";
import { t } from "@/lib/i18n";

const tagsRoute = getRouteApi("/protected/settings/tags");

/** Stable empty list: `data?.data ?? []` would build a new array each render. */
const NO_TAGS: TagDto[] = [];

/**
 * Tag management (Phase 4, K3 = general service): a Settings tab on the
 * shared DataTablePage. Tags are create/renamed/deleted here; attaching
 * happens on the taggable entities themselves (meeting detail).
 *
 * Three flows meet on this screen and each owns its machinery elsewhere:
 * the CRUD editor (tag-editor-dialog), the smart merge with its run/proposal
 * state machine (use-smart-tag-merge) and the manual merge with its modes
 * (use-manual-tag-merge). What stays here is the table and the wiring.
 */
export function TagsSection() {
    const canManage = usePermission([PERMISSIONS.TAG_MANAGE]);
    // The merge history is the audit's own view, so its audience is the
    // audit's audience — hidden from a tag manager who cannot read it,
    // the same way the picker is hidden from a person who cannot tag.
    const canViewHistory = usePermission([PERMISSIONS.AUDIT_VIEW]);

    const search = tagsRoute.useSearch();
    const navigate = tagsRoute.useNavigate();

    const listView = useListView({ search, navigate });

    const url = useDataTableUrlState({
        search: search as unknown as Record<string, unknown>,
        navigate,
        urlState: {
            pagination: { pageKey: "tags_page", pageSizeKey: "tags_per_page" },
            sorting: { sortKey: "tags_sort", orderKey: "tags_order" },
            globalFilter: { enabled: true, key: "tags_filter" },
        },
    });

    const { data, isLoading, isError, isFetching, refetch } = useTags({
        page: url.pagination.pageIndex + 1,
        per_page: url.pagination.pageSize,
        sort: url.activeSort?.id,
        order: url.activeSort?.desc ? "desc" : "asc",
        filter: url.globalFilter || undefined,
    });

    const tags = data?.data ?? NO_TAGS;

    // The merge picker needs the whole vocabulary; the default options cap is
    // 100 and the hub already carries more tags than that.
    const { data: allTagOptions } = useTagOptions(undefined, 500);

    const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

    const selectedTags = useMemo(
        () =>
            tags.filter((tag) => Boolean(rowSelection[String(tag.id)])),
        [tags, rowSelection],
    );

    const selectionScope = [
        url.globalFilter ?? "",
        url.activeSort?.id ?? "",
        url.activeSort?.desc ? "desc" : "asc",
    ].join("|");

    // The ticked ids belonged to one result set; carrying them into
    // another would make the bulk count a claim about rows nobody sees.
    // Reading the scope through the ref comparison names it as a real
    // dependency of the effect, so the reset stays tied to the scope
    // actually changing (nothing is ticked before mount).
    const lastSelectionScopeRef = useRef(selectionScope);

    useEffect(() => {
        if (lastSelectionScopeRef.current === selectionScope) return;
        lastSelectionScopeRef.current = selectionScope;
        setRowSelection({});
    }, [selectionScope]);

    const smart = useSmartTagMerge(tags);

    // A successful bulk merge removes rows the ticks still point at.
    const manual = useManualTagMerge(() => setRowSelection({}));

    const remove = useDeleteTag();

    const [editorOpen, setEditorOpen] = useState(false);
    const [editing, setEditing] = useState<TagDto | null>(null);
    const [historyOpen, setHistoryOpen] = useState(false);

    const openCreate = () => {
        setEditing(null);
        setEditorOpen(true);
    };

    const openEdit = (tag: TagDto) => {
        setEditing(tag);
        setEditorOpen(true);
    };

    const columns: ColumnDef<StockFeatures, TagDto>[] = [
        ...(canManage
            ? [dataTableSelectColumn<TagDto>()]
            : []),
        {
            accessorKey: "name",
            header: t("tags.columns.name"),
            enableSorting: true,
            cell: ({ row }: { row: Row<StockFeatures, TagDto> }) => (
                <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="flex items-center gap-2 font-medium">
                        {row.original.color ? (
                            <span
                                aria-hidden
                                className="size-3 shrink-0 rounded-full border"
                                style={{ backgroundColor: row.original.color }}
                            />
                        ) : (
                            <IconHash className="size-3.5 shrink-0 text-muted-foreground" />
                        )}
                        {row.original.name}
                    </span>
                    {row.original.description && (
                        <span className="text-muted-foreground line-clamp-1 text-xs">
                            {row.original.description}
                        </span>
                    )}
                </span>
            ),
        },
        {
            accessorKey: "slug",
            header: t("tags.columns.slug"),
            enableSorting: false,
            cell: ({ row }: { row: Row<StockFeatures, TagDto> }) => (
                <span
                    dir="ltr"
                    className="text-muted-foreground"
                >
                    {row.original.slug}
                </span>
            ),
        },
        {
            accessorKey: "usage_count",
            header: t("tags.columns.usageCount"),
            enableSorting: true,
            cell: ({ row }: { row: Row<StockFeatures, TagDto> }) => (
                // The count is the question a tag raises — "where was this
                // used?" — and the answer is the meetings list, filtered to
                // the slug, one click away. A real link, not an onclick
                // navigation: the same URL state the chips navigate to.
                <button
                    type="button"
                    onClick={() => {
                        void navigate({
                            to: "/board-meetings",
                            search: { tags: [row.original.slug] },
                        });
                    }}
                    title={t("tags.usageLink")}
                    className="text-muted-foreground cursor-pointer underline-offset-4 transition-colors hover:text-foreground hover:underline"
                >
                    {(row.original.usage_count ?? 0).toLocaleString("fa-IR")}
                </button>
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
                          row: Row<StockFeatures, TagDto>;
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
                                      remove.mutate(row.original.id)
                                  }
                                  isPending={remove.isPending}
                                  message={t("tags.deleteMessageWithUsage", {
                                      name: row.original.name,
                                      count: (
                                          row.original.usage_count ?? 0
                                      ).toLocaleString("fa-IR"),
                                  })}
                              />
                          </div>
                      ),
                  } satisfies ColumnDef<StockFeatures, TagDto>,
              ]
            : []),
    ];

    const table = useDataTable({
        columns,
        data: tags,
        meta: data?.meta,
        url,
        enableRowSelection: canManage,
        rowSelection,
        onRowSelectionChange: setRowSelection,
        getRowId: (row: TagDto) => String(row.id),
    });

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <IconTag className="size-5" />
                    {t("tags.title")}
                </CardTitle>
                <CardDescription>
                    {t("tags.description")}
                </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                <div className="flex flex-wrap items-center justify-end gap-3 px-4 pt-4">
                    {canManage && (
                        <>
                            {smart.pendingMergeRun !== null && (
                                <TagMergePendingAlert focus={smart.mergeFocus} step={smart.mergeStep} />
                            )}
                            {canViewHistory && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setHistoryOpen(true)}
                                >
                                    <IconHistory className="size-4" />
                                    {t("tags.history.title")}
                                </Button>
                            )}
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => smart.setAskOpen(true)}
                                disabled={smart.proposing}
                            >
                                {smart.proposing ? (
                                    <Spinner />
                                ) : (
                                    <IconGitMerge className="size-4" />
                                )}
                                {t("tags.smartMerge")}
                            </Button>
                            <Button type="button" onClick={openCreate}>
                                <IconPlus className="size-4" />
                                {t("tags.addTag")}
                            </Button>
                        </>
                    )}
                </div>

                <DataTablePage
                    table={table}
                    meta={data?.meta}
                    isLoading={isLoading}
                    isError={isError}
                    title=""
                    icon={IconTag}
                    embedded
                    searchPlaceholder={t("tags.searchPlaceholder")}
                    searchMode="manual"
                    globalFilter={url.globalFilter}
                    onGlobalFilterChange={url.onGlobalFilterChange}
                    actions={[
                        {
                            id: "refresh",
                            label: t("tags.refresh"),
                            icon: IconRefresh,
                            onClick: () => refetch(),
                            disabled: isFetching,
                        },
                    ]}
                    onRetry={() => refetch()}
                    colSpan={columns.length}
                    views={TABLE_AND_CARD_VIEWS}
                    view={listView.view}
                    onViewChange={listView.setView}
                    renderView={(mode) =>
                        mode === "card" ? (
                            <RecordCardGrid>
                                {tags.map((tag) => (
                                    <RecordCard
                                        key={tag.id}
                                        title={
                                            <span className="flex items-center gap-2 font-medium">
                                                {tag.color ? (
                                                    <span
                                                        aria-hidden
                                                        className="size-3 shrink-0 rounded-full border"
                                                        style={{
                                                            backgroundColor:
                                                                tag.color,
                                                        }}
                                                    />
                                                ) : (
                                                    <IconHash className="size-3.5 shrink-0 text-muted-foreground" />
                                                )}
                                                {tag.name}
                                            </span>
                                        }
                                        subtitle={
                                            <span dir="ltr">{tag.slug}</span>
                                        }
                                        icon={IconTag}
                                        items={[
                                            {
                                                icon: IconHash,
                                                label: t("tags.usageCount", {
                                                    n: (
                                                        tag.usage_count ?? 0
                                                    ).toLocaleString("fa-IR"),
                                                }),
                                            },
                                        ]}
                                        actions={[
                                            {
                                                icon: (
                                                    <IconPencil className="size-4" />
                                                ),
                                                label: t("common.edit"),
                                                onClick: () => openEdit(tag),
                                                permission:
                                                    PERMISSIONS.TAG_MANAGE,
                                            },
                                            {
                                                type: "confirm-delete",
                                                label: t("common.delete"),
                                                message: t(
                                                    "tags.deleteMessageWithUsage",
                                                    {
                                                        name: tag.name,
                                                        count: (
                                                            tag.usage_count ?? 0
                                                        ).toLocaleString("fa-IR"),
                                                    },
                                                ),
                                                onConfirm: () =>
                                                    remove.mutate(tag.id),
                                                isPending: remove.isPending,
                                                permission:
                                                    PERMISSIONS.TAG_MANAGE,
                                            },
                                        ]}
                                    />
                                ))}
                            </RecordCardGrid>
                        ) : null
                    }
                    emptyMessage={t("tags.emptyMessage")}
                    bulkActions={
                        canManage
                            ? [
                                  {
                                      id: "merge-selected",
                                      label: t("tags.manual.bulkTitle"),
                                      icon: IconGitMerge,
                                      onClick: () => manual.openBulk(selectedTags),
                                      disabled: selectedTags.length < 2,
                                  },
                              ]
                            : undefined
                    }
                />
            </CardContent>

            <TagEditorDialog
                open={editorOpen}
                onOpenChange={setEditorOpen}
                editing={editing}
                allTagOptions={allTagOptions ?? tags}
                onMergeInto={(sourceSlug, canonicalSlug) =>
                    manual.openSingle(sourceSlug, canonicalSlug)
                }
                onUseExisting={(match) => {
                    // "Use existing" resolves to the full row the parent
                    // already holds, so the description and usage survive
                    // the switch; the near row carries only the wire's
                    // fields. Filling the rest is the person's to see, not
                    // to retype.
                    const full =
                        allTagOptions?.find(
                            (tag) => tag.slug === match.slug,
                        ) ??
                        tags.find((tag) => tag.slug === match.slug) ?? {
                            ...match,
                            description: null,
                        };

                    setEditing(full);
                    toast.info(
                        t("tags.near.usedToast", { name: match.name }),
                    );
                }}
            />

            <TagMergeHistoryDialog
                open={historyOpen}
                onOpenChange={setHistoryOpen}
            />
            <TagMergeAskDialog
                open={smart.askOpen}
                onOpenChange={smart.setAskOpen}
                isProposing={smart.isProposing}
                onSubmit={smart.startMerge}
            />
            <TagMergeDialog
                open={smart.mergeOpen}
                onOpenChange={smart.setMergeOpen}
                proposal={smart.proposal}
                isAccepting={smart.isAccepting}
                isStale={smart.isProposalStale}
                onRerun={smart.mergeFocus !== null ? smart.rerunMerge : undefined}
                onAccept={smart.applyGroups}
            />
            <ManualTagMergeDialog
                open={manual.open}
                onOpenChange={manual.handleOpenChange}
                mode={manual.mode}
                tags={
                    manual.mode === "bulk"
                        ? manual.bulkTags ?? []
                        : allTagOptions ?? tags
                }
                isAccepting={manual.isAccepting}
                defaultCanonicalSlug={manual.canonicalSlug}
                singleSourceSlug={manual.singleSourceSlug}
                onAccept={manual.applyGroups}
            />
        </Card>
    );
}
