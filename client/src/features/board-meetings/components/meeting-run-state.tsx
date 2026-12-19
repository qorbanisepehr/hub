import IconCheck from "@tabler/icons-react/icons/IconCheck";
import IconClock from "@tabler/icons-react/icons/IconClock";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";

import { Badge } from "@/components/ui/badge";
import type { AgentActivity } from "@/lib/realtime/run-activity";
import { t } from "@/lib/i18n";

/**
 * The summary state of one row, as a list can afford to show it.
 *
 * The list used to answer one question — has a summary been written — and a
 * bulk made the other question visible: forty rows just queued, and no way to
 * tell which worker had reached and which were still in line. The live state
 * wins over the stored one while it exists, because a run under way means the
 * stored answer is about to be replaced.
 *
 * Only what the list row carries is read here. The `pending` stamp lives on the
 * summary artifact, which the list does not load, so a tab that never heard an
 * event falls back to "has a summary or not" — a coarser answer, but one the
 * row actually has.
 */
export function MeetingRunState({
    hasSummary,
    activity,
    className,
}: {
    hasSummary: boolean;
    /** The live entry for this meeting, when one is under way. */
    activity?: AgentActivity;
    className?: string;
}) {
    if (activity !== undefined) {
        const queued = activity.state === "queued";

        return (
            <Badge
                variant={queued ? "outline" : "info"}
                className={className}
                title={activity.model ?? undefined}
            >
                {queued ? (
                    <IconClock className="size-3" />
                ) : (
                    <IconLoader2 className="size-3 animate-spin" />
                )}
                {queued ? t("boardMeetings.run.queued") : t("boardMeetings.run.running")}
            </Badge>
        );
    }

    if (hasSummary) {
        return (
            <Badge variant="success" className={className}>
                <IconCheck className="size-3" />
                {t("boardMeetings.run.ready")}
            </Badge>
        );
    }

    return <span className="text-muted-foreground text-xs">—</span>;
}
