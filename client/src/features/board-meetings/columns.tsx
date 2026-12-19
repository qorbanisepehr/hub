import { DataTableColumnHeader } from "@/components/data-table/column-header";
import { RowActions } from "@/components/shared/row-actions";
import { Badge } from "@/components/ui/badge";
import { toPersianDate } from "@/lib/date-format";
import { t } from "@/lib/i18n";
import { toPersianDigits } from "@/lib/jalali";
import { activityOfSubject, useAgentActivity } from "@/lib/realtime/run-activity";
import { TagBadge } from "@/features/tags/components/tag-badge";
import IconEye from "@tabler/icons-react/icons/IconEye";
import IconMessage2Ai from "@tabler/icons-react/icons/IconMessage2Ai";
import { Link } from "@tanstack/react-router";
import { type ColumnDef, type StockFeatures } from "@tanstack/react-table";
import { MeetingRunState } from "./components/meeting-run-state";
import type { BoardMeetingDto } from "./types";

/**
 * «—» for an empty count, the same way the rest of the app renders a zero.
 */
function countOrDash(count: number): string {
    return count > 0 ? count.toLocaleString("fa-IR") : "—";
}

/**
 * Board meeting columns: تاریخ جلسه (Jalali rendering of the canonical
 * Gregorian date — sortable and the default sort) / شمارهٔ جلسه (the
 * registry key, so an extraordinary second session in a day is
 * distinguishable) / حاضران / عملیات. A مصوبات count used to sit here;
 * the numbers live on the meeting's documents now (vault idea 567), so
 * the list does not repeat them.
 *
 * Only `held_on` is sortable: the backend whitelists `held_on`,
 * `sequence` and `imported_at`, and a column whose id is not on that list
 * would silently fall back to the default sort. Everything derived —
 * the registry label, the attendee count — is pinned to `enableSorting:
 * false` for that reason.
 */
export const boardMeetingColumns: ColumnDef<StockFeatures, BoardMeetingDto>[] =
    [
        {
            accessorKey: "held_on",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title={t("boardMeetings.columns.date")} />
            ),
            cell: ({ row }) => (
                <Link
                    to="/board-meetings/$meetingId"
                    params={{ meetingId: String(row.original.id) }}
                    className="text-sm text-muted-foreground transition-colors hover:text-primary"
                    title={row.original.held_on ?? undefined}
                >
                    {toPersianDate(row.original.held_on)}
                </Link>
            ),
            meta: { displayName: t("boardMeetings.columns.date") },
        },
        {
            accessorKey: "registry_label",
            enableSorting: false,
            header: () => (
                <span className="text-sm font-medium">{t("boardMeetings.columns.number")}</span>
            ),
            cell: ({ row }) => (
                <span dir="ltr" className="text-sm font-medium">
                    {toPersianDigits(row.original.registry_label)}
                </span>
            ),
            meta: { displayName: t("boardMeetings.columns.number") },
        },
        {
            accessorKey: "attendee_count",
            enableSorting: false,
            header: () => <span className="text-sm font-medium">{t("boardMeetings.columns.attendees")}</span>,
            cell: ({ row }) => (
                <span className="text-sm text-muted-foreground">
                    {countOrDash(row.original.attendee_count)}
                </span>
            ),
            meta: { displayName: t("boardMeetings.columns.attendees") },
        },
        {
            accessorKey: "tags",
            enableSorting: false,
            header: () => <span className="text-sm font-medium">{t("boardMeetings.tags.label")}</span>,
            cell: ({ row }) => {
                const visibleTags = row.original.tags.slice(0, 3);
                const hiddenTagCount =
                    row.original.tags.length - visibleTags.length;
                return (
                    <div className="mt-auto flex flex-wrap items-center gap-2">
                        {visibleTags.map((tag) => (
                            <TagBadge
                                key={tag.slug}
                                name={tag.name}
                                color={tag.color}
                            />
                        ))}
                        {hiddenTagCount > 0 && (
                            <Badge variant="secondary">
                                {hiddenTagCount.toLocaleString("fa-IR")}+
                            </Badge>
                        )}
                    </div>
                );
            },
            meta: { displayName: t("boardMeetings.tags.label") },
        },
        {
            accessorKey: "has_summary",
            enableSorting: false,
            header: () => (
                <div>
                    <IconMessage2Ai className="size-5 mx-auto" />
                </div>
            ),
            // Live state, not just the stored one: a bulk queues dozens of
            // runs at once, and the list is where a person watches them land.
            // Reading it here rather than through a prop keeps the column
            // usable from anywhere the table is rendered.
            cell: ({ row }) => {
                const activity = useAgentActivity();

                return (
                    <div className="flex justify-center">
                        <MeetingRunState
                            hasSummary={row.original.has_summary}
                            activity={
                                activityOfSubject(
                                    activity,
                                    "board-meeting",
                                    row.original.id,
                                ) ?? undefined
                            }
                        />
                    </div>
                );
            },
            meta: { displayName: t("boardMeetings.columns.smartSummary") },
        },
        {
            id: "actions",
            header: t("common.actions"),
            cell: ({ row }) => (
                <RowActions
                    actions={[
                        {
                            icon: <IconEye className="size-4" />,
                            label: t("boardMeetings.columns.view"),
                            href: `/board-meetings/${row.original.id}`,
                        },
                    ]}
                />
            ),
            enableSorting: false,
            enableHiding: false,
        },
    ];
