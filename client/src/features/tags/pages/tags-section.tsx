import { useCallback, useEffect, useMemo, useState } from "react";
import { getRouteApi } from "@tanstack/react-router";
import type {
    ColumnDef,
    Row,
    RowSelectionState,
    StockFeatures,
} from "@tanstack/react-table";
import {
    IconGitMerge,
    IconHash,
    IconPencil,
    IconPlus,
    IconRefresh,
    IconTag,
} from "@tabler/icons-react";
import { toast } from "sonner";

import {
    DataTablePage,
    RecordCard,
    RecordCardGrid,
    TABLE_AND_CARD_VIEWS,
    dataTableSelectColumn,
    useListView,
} from "@/components/data-table";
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
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    useDataTable,
    useDataTableUrlState,
} from "@/hooks/use-data-table-page";
import { usePermission } from "@/features/auth/components/permission-guard";
import { useRunProgressChannel } from "@/lib/realtime/use-run-progress-channel";
import {
    runProgressDetailOf,
    type RunProgressDetail,
} from "@/lib/realtime/types";
import {
    useAcceptTagMerges,
    useCreateTag,
    useDeleteTag,
    useFetchTagMergeProposal,
    useProposeTagMerges,
    useTagOptions,
    useTags,
    useUpdateTag,
} from "../hooks";
import { TagMergeDialog } from "../components/tag-merge-dialog";
import { TagMergeAskDialog } from "../components/tag-merge-ask-dialog";
import { ManualTagMergeDialog } from "../components/manual-tag-merge-dialog";
import { TagMergePendingAlert } from "../components/tag-merge-pending-alert";

import {
    isRunState,
    type TagDto,
    type TagMergeFocus,
    type TagMergeProposalDto,
} from "../types";
import { getApiError, getApiErrorStatus } from "@/lib/error-utils";
import { PERMISSIONS } from "@/lib/permissions";
import { t } from "@/lib/i18n";

const tagsRoute = getRouteApi("/protected/settings/tags");

/** The slug rule the backend enforces — mirrored client-side for UX. */
// Built from a string: TS's regex type-checker does not know Script property
// names (\p{Arabic}/\p{Latin}) even though the runtime accepts them.
const SLUG_PATTERN = new RegExp("^[\\p{Script=Arabic}\\p{Script=Latin}\\p{Number}_-]+$", "u");

/**
 * Tag management (Phase 4, K3 = general service): a Settings tab on the
 * shared DataTablePage. Tags are create/renamed/deleted here; attaching
 * happens on the taggable entities themselves (meeting detail).
 */
export function TagsSection() {
    const canManage = usePermission([PERMISSIONS.TAG_MANAGE]);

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
    // The merge picker needs the whole vocabulary; the default options cap is
    // 100 and the hub already carries more tags than that.
    const { data: allTagOptions } = useTagOptions(undefined, 500);

    const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

    const selectedTags = useMemo(
        () =>
            (data?.data ?? []).filter(
                (tag) => Boolean(rowSelection[String(tag.id)]),
            ),
        [data?.data, rowSelection],
    );

    const selectionScope = [
        url.globalFilter ?? "",
        url.activeSort?.id ?? "",
        url.activeSort?.desc ? "desc" : "asc",
    ].join("|");

    useEffect(() => {
        // The ticked ids belonged to one result set; carrying them into
        // another would make the bulk count a claim about rows nobody sees.
        setRowSelection({});
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectionScope]);

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<TagDto | null>(null);
    const [name, setName] = useState("");
    const [slug, setSlug] = useState("");

    // Consolidation lives beside the CRUD, not inside it: the proposal is an
    // answer the server computes on demand and the client holds until the
    // person decides, so there is nothing here to load on mount.
    const [mergeOpen, setMergeOpen] = useState(false);
    const [proposal, setProposal] = useState<TagMergeProposalDto | null>(null);
    const [manualMergeOpen, setManualMergeOpen] = useState(false);
    const [manualCanonicalSlug, setManualCanonicalSlug] = useState<string | null>(null);
    const [manualDuplicateSlugs, setManualDuplicateSlugs] = useState<string[]>([]);
    const [manualSingleSourceSlug, setManualSingleSourceSlug] = useState<string | null>(null);
    const [manualMode, setManualMode] = useState<"bulk" | "manual" | "single">("manual");
    const [manualTags, setManualTags] = useState<TagDto[] | null>(null);

    const propose = useProposeTagMerges();
    const fetchProposal = useFetchTagMergeProposal();

    // The question the current run was asked, held beside the proposal so the
    // dialog can say what it covers.
    const [mergeFocus, setMergeFocus] = useState<TagMergeFocus | null>(null);
    const [askOpen, setAskOpen] = useState(false);

    // The run whose proposal we are waiting for. Held so the button keeps its
    // spinner until the answer exists, and cleared the moment it does.
    const [pendingMergeRun, setPendingMergeRun] = useState<string | null>(null);

    // The step the worker last reported for that run: "segment 2 of 4" while a
    // large vocabulary is read in pieces. Purely presentational — the durable
    // answer is always the run's cache, read below.
    const [mergeStep, setMergeStep] = useState<RunProgressDetail | null>(null);

    const openMerge = () => setAskOpen(true);

    const startMerge = (focus: TagMergeFocus) => {
        setMergeFocus(focus);
        setMergeStep(null);
        setAskOpen(false);
        propose.mutate(focus, {
            onSuccess: (runId) => setPendingMergeRun(runId),
        });
    };

    // The proposal is computed on a worker, so `POST` only starts it. The run
    // events say when to read the answer — and a run that failed says why,
    // which is the one thing a spinner alone could never tell. The read itself
    // is a cache lookup keyed by the run id, never a second model call.
    const loadProposal = useCallback(
        (runId: string) => {
            fetchProposal.mutate(runId, {
                onSuccess: (result) => {
                    if (isRunState(result)) {
                        // The worker says finished but the answer is not
                        // readable yet (a cache write racing the event): stay
                        // in "waiting" rather than showing an empty proposal.
                        if (result.state === "failed") {
                            setPendingMergeRun(null);
                            toast.error(
                                result.message ??
                                    t("tags.proposeFailed"),
                            );
                        }
                        return;
                    }

                    setPendingMergeRun(null);
                    setMergeStep(null);
                    setProposal(result);
                    setMergeOpen(true);
                },
            });
        },
        [fetchProposal],
    );

    useRunProgressChannel((progress) => {
        if (
            progress.channel !== "tags" ||
            progress.run_id !== pendingMergeRun
        ) {
            return;
        }

        if (progress.state === "finished") {
            setPendingMergeRun(null);
            setMergeStep(null);
            loadProposal(progress.run_id);
        } else if (progress.state === "failed") {
            setPendingMergeRun(null);
            setMergeStep(null);

            const context = progress.context;
            const reason = context["reason"];

            toast.error(
                reason === "not_configured"
                    ? t("tags.aiNotConfigured")
                    : reason === "timed_out" && typeof context["message"] === "string"
                      ? context["message"]
                      : typeof reason === "string" && reason !== ""
                        ? reason
                        : t("tags.proposeFailed"),
            );
        } else {
            // A step event: "segment 2 of 4" or the reconcile pass. Kept as
            // the whole context, not the bare step key, because a segmented
            // run's movement is in the counts.
            setMergeStep(runProgressDetailOf(progress));
        }
    }, "tags");

    const openCreate = () => {
        setEditing(null);
        setName("");
        setSlug("");
        setDialogOpen(true);
    };

    const openEdit = (tag: TagDto) => {
        setEditing(tag);
        setName(tag.name);
        setSlug(tag.slug);
        setDialogOpen(true);
    };

    const create = useCreateTag();
    const update = useUpdateTag();
    const remove = useDeleteTag();
    const accept = useAcceptTagMerges();
    const proposing = propose.isPending || pendingMergeRun !== null;

    const rerunMerge = () => {
        if (mergeFocus !== null) {
            startMerge(mergeFocus);
        }
    };

    // A proposal names slugs and counts read at a moment; the footer promises
    // how many tags disappear. The server stamps it with the vocabulary's
    // newest write time, so a merge or rename in another tab while this one is
    // reading turns "a group silently vanished" into a warning - checked
    // against the live list, which the accept itself will also re-check.
    const isProposalStale = useMemo(() => {
        const stamp = proposal?.stamp;

        if (stamp === undefined || stamp === 0) {
            return false;
        }

        const newest = Math.max(
            0,
            ...(data?.data ?? []).map((tag) => {
                const updatedAt = (tag as { updated_at?: unknown }).updated_at;

                return typeof updatedAt === "string"
                    ? Date.parse(updatedAt) / 1000
                    : 0;
            }),
        );

        return newest > stamp;
    }, [proposal, data]);

    const slugValid = SLUG_PATTERN.test(slug);
    const saveDisabled =
        name.trim() === "" ||
        slug === "" ||
        !slugValid ||
        create.isPending ||
        update.isPending;

    const handleSave = () => {
        if (editing) {
            update.mutate(
                { id: editing.id, name: name.trim(), slug },
                {
                    onSuccess: () => setDialogOpen(false),
                    // A name collision is a signal, not a dead end: the hub
                    // already carries that label, so the person most likely
                    // wants the two tags to become one. Send them straight to
                    // the merge dialog with the colliding tag pre-picked.
                    onError: (error) => {
                        const existing = (allTagOptions ?? []).find(
                            (tag) =>
                                tag.name === name.trim() &&
                                tag.slug !== editing.slug,
                        );

                        if (getApiErrorStatus(error) === 422 && existing) {
                            toast.info(
                                t("tags.collisionPicked", {
                                    name: existing.name,
                                }),
                            );
                            setDialogOpen(false);
                            setManualMode("single");
                            setManualDuplicateSlugs([]);
                            setManualSingleSourceSlug(editing.slug);
                            setManualCanonicalSlug(existing.slug);
                            setManualMergeOpen(true);
                            return;
                        }

                        toast.error(
                            getApiError(error) ?? t("tags.saveError"),
                        );
                    },
                },
            );
        } else {
            create.mutate(
                { name: name.trim(), slug },
                {
                    onSuccess: () => setDialogOpen(false),
                    onError: (error) =>
                        toast.error(
                            getApiError(error) ?? t("tags.createError"),
                        ),
                },
            );
        }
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
                <span className="font-medium">{row.original.name}</span>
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
                <span className="text-muted-foreground">
                    {(row.original.usage_count ?? 0).toLocaleString("fa-IR")}
                </span>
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
                              />
                          </div>
                      ),
                  } satisfies ColumnDef<StockFeatures, TagDto>,
              ]
            : []),
    ];

    const table = useDataTable({
        columns,
        data: data?.data ?? [],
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
                            {pendingMergeRun !== null && (
                                <TagMergePendingAlert focus={mergeFocus} step={mergeStep} />
                            )}
                            <Button
                                type="button"
                                variant="outline"
                                onClick={openMerge}
                                disabled={proposing}
                            >
                                {proposing ? (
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
                                {(data?.data ?? []).map((tag) => (
                                    <RecordCard
                                        key={tag.id}
                                        title={tag.name}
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
                                                    "tags.deleteMessage",
                                                    { name: tag.name },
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
                                      onClick: () => {
                                          setManualMode("bulk");
                                          setManualTags(selectedTags);
                                          setManualSingleSourceSlug(null);
                                          setManualCanonicalSlug(null);
                                          setManualDuplicateSlugs([]);
                                          setManualMergeOpen(true);
                                      },
                                      disabled: selectedTags.length < 2,
                                  },
                              ]
                            : undefined
                    }
                />
            </CardContent>

            <ResponsiveDialog
                open={dialogOpen} onOpenChange={setDialogOpen}
                size="md"
                title={
                    editing
                        ? t("tags.editor.editTitle")
                        : t("tags.editor.createTitle")
                }
                description={
                    editing
                    ? t("tags.editor.editDescription")
                    : t("tags.editor.createDescription")
                }
                footer={
                    <>
                        {editing && (
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => {
                                    setDialogOpen(false);
                                    setManualMode("single");
                                    setManualDuplicateSlugs([]);
                                    setManualSingleSourceSlug(editing.slug);
                                    setManualCanonicalSlug(null);
                                    setManualMergeOpen(true);
                                }}
                            >
                                <IconGitMerge className="size-4" />
                                {t("tags.editor.mergeInto")}
                            </Button>
                        )}
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDialogOpen(false)}
                        >
                            {t("common.cancel")}
                        </Button>
                        <Button
                            type="button"
                            onClick={handleSave}
                            disabled={saveDisabled}
                        >
                            {t("common.save")}
                        </Button>
                    </>
                }
            >
                <div className="grid gap-4 py-2">
                    <div className="grid gap-2">
                        <Label htmlFor="tag-name">
                            {t("tags.columns.name")}
                        </Label>
                        <Input
                            id="tag-name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={t("tags.editor.namePlaceholder")}
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="tag-slug">
                            {t("tags.columns.slug")}
                        </Label>
                        <Input
                            id="tag-slug"
                            dir="ltr"
                            value={slug}
                            onChange={(e) => setSlug(e.target.value)}
                            placeholder="project-soongon"
                        />
                        {slug !== "" && !slugValid && (
                            <p className="text-destructive text-xs">
                                {t("tags.editor.slugInvalid")}
                            </p>
                        )}
                    </div>
                </div>
            </ResponsiveDialog>

            <TagMergeAskDialog
                open={askOpen}
                onOpenChange={setAskOpen}
                isProposing={propose.isPending}
                onSubmit={startMerge}
            />
            <TagMergeDialog
                open={mergeOpen}
                onOpenChange={setMergeOpen}
                proposal={proposal}
                isAccepting={accept.isPending}
                isStale={isProposalStale}
                onRerun={mergeFocus !== null ? rerunMerge : undefined}
                onAccept={(groups) =>
                    accept.mutate(
                        { groups },
                        { onSuccess: () => setMergeOpen(false) },
                    )
                }
            />
            <ManualTagMergeDialog
                open={manualMergeOpen}
                onOpenChange={(open) => {
                    setManualMergeOpen(open);
                    if (!open) {
                        setManualSingleSourceSlug(null);
                        setManualCanonicalSlug(null);
                        setManualDuplicateSlugs([]);
                    }
                }}
                mode={manualMode}
                tags={
                    manualMode === "bulk"
                        ? manualTags ?? []
                        : allTagOptions ?? data?.data ?? []
                }
                isAccepting={accept.isPending}
                defaultCanonicalSlug={manualCanonicalSlug}
                defaultDuplicateSlugs={manualDuplicateSlugs}
                singleSourceSlug={manualSingleSourceSlug}
                onAccept={(groups) =>
                    accept.mutate(
                        { groups },
                        { onSuccess: () => {
                            setManualMergeOpen(false);
                            setManualCanonicalSlug(null);
                            setManualDuplicateSlugs([]);
                            setManualSingleSourceSlug(null);
                            setRowSelection({});
                        } },
                    )
                }
            />
        </Card>
    );
}
