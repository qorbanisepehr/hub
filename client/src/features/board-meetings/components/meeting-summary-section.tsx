import {
    IconAlertCircle,
    IconRobot,
    IconTextScanAi,
} from "@tabler/icons-react";

import { Badge } from "@/components/ui/badge";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { EmptyState } from "@/components/layout";
import { usePermission } from "@/features/auth/components/permission-guard";
import { PERMISSIONS } from "@/lib/permissions";
import type {
    RunProgress,
    RunState,
    RunStep,
} from "@/lib/realtime/types";
import { RunStatus } from "./run-status";
import {
    SUMMARY_FIELDS,
    SUMMARY_STATUS_VARIANTS,
    reasonText,
    statusText,
} from "../summary-copy";
import { hasContent, isRunInFlight, readFields, runStartedAt } from "../summary-read";
import { SummaryDecision, SummaryValueText } from "./summary-decision";
import { RunControls, type SummaryRunPayload } from "./run-controls";
import type {
    MeetingSummaryArtifact,
    MeetingSummaryFieldName,
} from "../types";

/**
 * The smart-analysis tab: what a run of the model produced for this meeting,
 * what it proposed that is still undecided, and the controls that start or
 * redo a run.
 *
 * A run *proposes*; it does not write. So this tab has two jobs that are not
 * the same job — showing what the meeting is, and offering an undecided claim
 * for a verdict — and keeping them apart is most of the design. The decision
 * panel is the only callout on the screen because it is the only thing on
 * screen that is a question.
 */
export function MeetingSummarySection({
    summary,
    tags,
    onGenerate,
    onAccept,
    onDismiss,
    onCancelRun,
    isGenerating,
    isAccepting,
    isDismissing,
    isCancellingRun,
    run,
    steps,
}: {
    summary: MeetingSummaryArtifact | null;
    tags: string[];
    onGenerate: (payload: SummaryRunPayload) => void;
    onAccept: (fields: MeetingSummaryFieldName[], tags: string[]) => void;
    onDismiss: () => void;
    /**
     * Stop the run that is under way.
     *
     * Offered only while one is: the live block is the only place it appears,
     * and the block only draws a `queued` or `running` run. Cancelling cannot
     * touch an answered proposal — that is the dismiss decision — so there is
     * nothing to offer once the run has reported.
     */
    onCancelRun: () => void;
    isGenerating: boolean;
    isAccepting: boolean;
    isDismissing: boolean;
    isCancellingRun: boolean;
    /**
     * The live run event for *this* meeting, or null when none has arrived.
     *
     * Passed in rather than subscribed to here: the section receives the
     * meeting as a prop and has no business knowing it came from a query, and
     * the page is what owns which meeting is on screen.
     */
    run: RunProgress | null;
    /** The named steps this run has reported, oldest first. */
    steps?: readonly RunStep[];
}) {
    const canUpdate = usePermission([PERMISSIONS.BOARD_MEETING_UPDATE]);

    const candidate = summary?.pending ?? null;

    /**
     * Whether a run is under way, as the row says it rather than as an event
     * said it earlier.
     *
     * Read from both of the places the stamp can sit — the candidate for a
     * review run, the status for an apply run — because only one of them is
     * touched in each mode, and reading the outer status alone made a review
     * run invisible on a freshly loaded page: the block fell back to the row,
     * the row said `none` or `ok`, and the whole "something is happening"
     * answer came from an event that a refresh has thrown away.
     */
    const isInFlight = isRunInFlight(summary);
    const hasSummary = hasContent(summary);

    /**
     * The latest run's terminal state, read from where that run wrote.
     *
     * A review run leaves the record untouched and reports on the candidate,
     * while an apply run writes itself to the row and clears the candidate. So
     * the candidate is the newest run whenever it exists, and the row's own
     * status is the fallback rather than the first answer. Reading the row first
     * let a fresh review run inherit an older apply failure: the row keeps the
     * status it had, so a run that had just succeeded was announced as failed,
     * with the previous failure's reason attached.
     */
    const runState: RunState | null = isInFlight
        ? "running"
        : candidate !== null
          ? candidate.status === "failed"
            ? "failed"
            : "finished"
          : summary === null
            ? null
            : summary.status === "failed"
              ? "failed"
              : summary.status === "none"
                ? null
                : "finished";

    // The same precedence for the reason: the newest run's, then the row's.
    // Under `review` a failed run is written to `pending`, so the reason may
    // only exist there, and under `apply` it may only exist on the row.
    const errorReason =
        reasonText(candidate?.error ?? null) ??
        reasonText(summary?.error ?? null);

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <RunControls
                    canRun={canUpdate}
                    isGenerating={isGenerating}
                    isRunning={isInFlight}
                    onGenerate={onGenerate}
                />

                {summary !== null && !isInFlight && (
                    <Badge variant={SUMMARY_STATUS_VARIANTS[summary.status]}>
                        {statusText(summary.status)}
                    </Badge>
                )}
            </div>

            <RunStatus
                state={runState}
                run={run}
                steps={steps}
                startedAt={runStartedAt(summary)}
                errorReason={errorReason}
                onCancel={canUpdate ? onCancelRun : undefined}
                isCancelling={isCancellingRun}
            />

            {candidate !== null && !isInFlight && (
                <SummaryDecision
                    current={summary ?? candidate}
                    candidate={candidate}
                    currentTags={tags}
                    onAccept={onAccept}
                    onDismiss={onDismiss}
                    isAccepting={isAccepting}
                    isDismissing={isDismissing}
                />
            )}

            {!isInFlight &&
                candidate === null &&
                !hasSummary &&
                !isGenerating && (
                    <EmptyState
                        icon={IconRobot}
                        message={
                            summary === null
                                ? t("boardMeetings.summary.emptyNotGenerated")
                                : t("boardMeetings.summary.emptyNotAccepted")
                        }
                    />
                )}

            {hasSummary && (
                <div className="flex flex-col gap-5">
                    {readFields(summary)
                        // The tag field is deliberately not a content section
                        // here. `suggested_tags` records what a run proposed,
                        // while the meeting's tags live on the pivot, and after
                        // a review-then-accept the two are allowed to differ
                        // because a person may have unticked some. Printing the
                        // model's last proposal as if it were the meeting's
                        // tagging would put two different answers to "what is
                        // this tagged with" on one screen. The field keeps its
                        // regenerate action; the tags have their own tab.
                        .filter((reading) => reading.name !== "suggested_tags")
                        .map((reading) => {
                            const config = SUMMARY_FIELDS.find(
                                (f) => f.name === reading.name,
                            );

                            if (config === undefined) {
                                return null;
                            }

                            const Icon = config.icon;
                            // A field whose state says `ok` but whose timestamp
                            // is null is a value a later run could not replace,
                            // so what is on screen is older than the run that
                            // last reported. Worth saying rather than hiding.
                            const isStale =
                                reading.state?.status === "ok" &&
                                reading.state.generated_at === null;

                            return (
                                <section
                                    key={reading.name}
                                    className="flex flex-col gap-1.5"
                                >
                                    <div className="flex items-center gap-2">
                                        <h4 className="flex items-center gap-1.5 text-sm font-medium">
                                            <Icon />
                                            {config.label}
                                        </h4>

                                        {reading.state?.status === "failed" && (
                                            <Badge variant="outline">
                                                {reasonText(
                                                    reading.state.error,
                                                ) ?? t("boardMeetings.summary.fieldStatuses.failed")}
                                            </Badge>
                                        )}

                                        {isStale && (
                                            <Badge variant="warning">
                                                <IconAlertCircle data-icon="inline-start" />
                                                {t("boardMeetings.summary.stale")}
                                            </Badge>
                                        )}

                                        {canUpdate && (
                                            <Button
                                                variant="ghost"
                                                size="icon-xs"
                                                className="ms-auto"
                                                disabled={
                                                    isGenerating || isInFlight
                                                }
                                                title={t("boardMeetings.summary.regenerateField", {
                                                      label: config.label,
                                                  })}
                                                onClick={() =>
                                                    onGenerate({
                                                        fields: [
                                                            reading.name as MeetingSummaryFieldName,
                                                        ],
                                                        mode: "review",
                                                    })
                                                }
                                            >
                                                <IconTextScanAi />
                                            </Button>
                                        )}
                                    </div>

                                    <div className="ps-6">
                                        {reading.isFilled ? (
                                            <SummaryValueText
                                                value={reading.value}
                                                isList={config.isList}
                                            />
                                        ) : (
                                            <p className="text-muted-foreground text-sm">
                                                {reading.state === null
                                                    ? t("boardMeetings.summary.fieldNotGenerated")
                                                    : t("boardMeetings.summary.fieldWroteNothing")}
                                            </p>
                                        )}
                                    </div>
                                </section>
                            );
                        })}

                    <Separator />

                    <p className="text-muted-foreground text-xs">
                        {summary?.provider && summary.model
                            ? t("boardMeetings.summary.modelLine", {
                                  provider: summary.provider,
                                  model: summary.model,
                              })
                            : t("boardMeetings.summary.modelUnknown")}
                        {summary?.generated_at
                            ? ` · ${summary.generated_at}`
                            : ""}
                    </p>
                </div>
            )}
        </div>
    );
}
