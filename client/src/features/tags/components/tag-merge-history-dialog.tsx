import { useState } from "react";
import IconRefresh from "@tabler/icons-react/icons/IconRefresh";

import { useAuditLogDetail, useAuditLogs } from "@/features/audit/hooks";
import type { AuditLog, AuditLogDetail } from "@/features/audit/types";
import { toPersianDate } from "@/lib/date-format";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { TagBadge } from "./tag-badge";

/**
 * The merge history, read from the audit the accept path already writes
 * (T10 / دور ۲). No new endpoint, no new storage: `tagging.merged` rows are
 * the record, and the dialog only reads them back — the list row names the
 * actor and the moment, the expanded row reads the run's own detail for the
 * groups and the moved count, because that is where the audit keeps them.
 */

/** The groups a `tagging.merged` row stores, as plain strings. */
function groupsOf(metadata: AuditLogDetail["metadata"]): {
    canonical: string;
    duplicates: string[];
}[] {
    const groups = metadata?.groups;

    if (!Array.isArray(groups)) {
        return [];
    }

    return groups.flatMap((group): {
        canonical: string;
        duplicates: string[];
    }[] => {
        if (typeof group !== "object" || group === null) {
            return [];
        }

        const canonical = (group as Record<string, unknown>).canonical;
        const duplicates = (group as Record<string, unknown>).duplicates;

        if (typeof canonical !== "string" || !Array.isArray(duplicates)) {
            return [];
        }

        return [
            {
                canonical,
                duplicates: duplicates.filter(
                    (slug): slug is string => typeof slug === "string",
                ),
            },
        ];
    });
}

function movedOf(metadata: AuditLogDetail["metadata"]): number {
    return typeof metadata?.attachments_moved === "number"
        ? metadata.attachments_moved
        : 0;
}

/** One merge, expanded: the groups as chips — the kept tag and what folded into it. */
function MergeHistoryDetail({ log }: { log: AuditLog }) {
    const { data, isLoading } = useAuditLogDetail(log.id);

    if (isLoading) {
        return (
            <div className="flex justify-center py-2">
                <Spinner />
            </div>
        );
    }

    const groups = groupsOf(data?.data.metadata ?? null);
    const moved = movedOf(data?.data.metadata ?? null);

    if (groups.length === 0) {
        return (
            <p className="text-muted-foreground px-4 pb-2 text-xs">
                {t("tags.history.noGroups")}
            </p>
        );
    }

    return (
        <div className="flex flex-col gap-2 px-4 pb-3">
            <p className="text-muted-foreground text-xs">
                {t("tags.history.moved", { n: moved.toLocaleString("fa-IR") })}
            </p>
            {groups.map((group) => (
                <div
                    key={group.canonical}
                    className="flex flex-wrap items-center gap-1.5"
                >
                    <TagBadge name={group.canonical} />
                    {group.duplicates.length > 0 && (
                        <>
                            <span className="text-muted-foreground text-xs">
                                {t("tags.history.folded")}
                            </span>
                            {group.duplicates.map((slug) => (
                                <TagBadge
                                    key={slug}
                                    name={slug}
                                    variant="secondary"
                                />
                            ))}
                        </>
                    )}
                </div>
            ))}
        </div>
    );
}

/** One merge, collapsed: who accepted it and when — the audit row itself. */
function MergeHistoryRow({ log }: { log: AuditLog }) {
    const [open, setOpen] = useState(false);

    return (
        <div className="rounded-lg border">
            <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                className="hover:bg-accent/50 flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-4 py-2.5 text-start transition-colors"
            >
                <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-sm">
                        {log.actor.display_name ??
                            log.actor.name ??
                            t("tags.history.actorSystem")}
                    </span>
                    <span className="text-muted-foreground text-xs">
                        {toPersianDate(log.created_at)}
                    </span>
                </span>
                <span className="text-muted-foreground text-xs">
                    {open
                        ? t("tags.history.collapse")
                        : t("tags.history.expand")}
                </span>
            </button>
            {open && <MergeHistoryDetail log={log} />}
        </div>
    );
}

export function TagMergeHistoryDialog({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const { data, isLoading, isError, refetch } = useAuditLogs({
        event: "tagging.merged",
        per_page: 20,
        sort: "created_at",
        order: "desc",
    });

    const logs = data?.data ?? [];

    return (
        <ResponsiveDialog
            open={open}
            onOpenChange={onOpenChange}
            size="md"
            title={t("tags.history.title")}
            description={t("tags.history.description")}
        >
            <div className="flex flex-col gap-2 py-2">
                {isLoading ? (
                    <div className="flex justify-center py-6">
                        <Spinner />
                    </div>
                ) : isError ? (
                    <div className="flex flex-col items-center gap-2 py-4">
                        <p className="text-destructive text-sm">
                            {t("errors.loadTitle")}
                        </p>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void refetch()}
                        >
                            <IconRefresh className="size-4" />
                            {t("common.retry")}
                        </Button>
                    </div>
                ) : logs.length === 0 ? (
                    <p className="text-muted-foreground py-4 text-center text-sm">
                        {t("tags.history.empty")}
                    </p>
                ) : (
                    logs.map((log) => <MergeHistoryRow key={log.id} log={log} />)
                )}
            </div>
        </ResponsiveDialog>
    );
}
