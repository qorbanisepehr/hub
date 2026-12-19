import { Link } from "@tanstack/react-router";
import IconCalendarStats from "@tabler/icons-react/icons/IconCalendarStats";
import IconUsers from "@tabler/icons-react/icons/IconUsers";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toPersianDate } from "@/lib/date-format";
import { t } from "@/lib/i18n";
import { toPersianDigits } from "@/lib/jalali";

import type { AgentActivity } from "@/lib/realtime/run-activity";
import { TagBadge } from "@/features/tags/components/tag-badge";
import type { BoardMeetingDto } from "../types";
import { MeetingRunState } from "./meeting-run-state";

const MAX_VISIBLE_TAGS = 3;

/**
 * One meeting as a card — the «کارتی» view of the same rows the table
 * renders. The registry key is the identity (the human title is optional),
 * so it leads and the Gregorian date is shown beside it in the same
 * Persian formatting the table column uses. The whole card is the link to
 * the detail page; there is no second affordance that says the same thing.
 */
export function MeetingCard({
    meeting,
    activity,
}: {
    meeting: BoardMeetingDto;
    /** The live summary run for this meeting, when one is under way. */
    activity?: AgentActivity;
}) {
    const visibleTags = meeting.tags.slice(0, MAX_VISIBLE_TAGS);
    const hiddenTagCount = meeting.tags.length - visibleTags.length;

    return (
        <Link
            to="/board-meetings/$meetingId"
            params={{ meetingId: String(meeting.id) }}
            className="block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
            <Card className="h-full gap-3 transition-colors hover:border-ring">
                <CardHeader className="gap-1">
                    <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span>{toPersianDigits(meeting.registry_label)}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
                            <MeetingRunState
                                hasSummary={meeting.has_summary}
                                activity={activity}
                            />
                            <span className="inline-flex items-center gap-1">
                                <IconCalendarStats className="size-3.5" />
                                {toPersianDate(meeting.held_on)}
                            </span>
                        </span>
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-3">
                    {meeting.title ? (
                        <p className="line-clamp-2 text-sm text-muted-foreground">
                            {meeting.title}
                        </p>
                    ) : (
                        <p className="text-sm text-muted-foreground/60">
                            {t("boardMeetings.card.untitled")}
                        </p>
                    )}

                    <div className="mt-auto flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <IconUsers className="size-3.5" />
                            {meeting.attendee_count.toLocaleString("fa-IR")} {t("boardMeetings.card.attendeesShort")}
                        </span>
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
                </CardContent>
            </Card>
        </Link>
    );
}
