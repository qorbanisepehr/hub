import { useMemo, useState } from "react";
import IconAlertCircle from "@tabler/icons-react/icons/IconAlertCircle";
import IconCheck from "@tabler/icons-react/icons/IconCheck";
import IconHash from "@tabler/icons-react/icons/IconHash";

import {
    Alert,
    AlertAction,
    AlertDescription,
    AlertTitle,
} from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldSet } from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";
import { t } from "@/lib/i18n";
import { usePermission } from "@/features/auth/components/permission-guard";
import { PERMISSIONS } from "@/lib/permissions";
import { SUMMARY_FIELDS, reasonText } from "../../summary-copy";
import {
    isEmptyValue,
    proposedTagNames,
    proposedTagSlugs,
    readField,
} from "../../summary-read";
import type {
    MeetingSummaryArtifact,
    MeetingSummaryFieldName,
} from "../../types";
import { FieldDecisionRow } from "./field-decision-row";
import { LegendRow } from "./legend-row";
import { TagDecision } from "./tag-decision";

export { SummaryValueText } from "./summary-value-text";

/**
 * The compare-and-decide panel: a run proposed something, and this is where a
 * person says which parts of it become the meeting's record.
 *
 * The granularity is per field and per tag, not "accept or reject", because
 * those are the two granularities a person can actually judge. A summary is
 * five independent claims about a meeting; accepting four and refusing one is
 * a normal outcome, not an edge case. A tag is a membership rather than a
 * piece of text, so it cannot be half-accepted — but it can be individually
 * ticked, which is what makes the granularity worth having.
 *
 * Everything starts ticked. That is a deliberate reading of the common case:
 * the panel exists so a person can *compare*, and once they have compared, the
 * model having got it right is the usual answer — so the useful action is one
 * click rather than five. Unticking is one click each, and "none of them" is
 * one click, so being wrong costs one click in every direction.
 *
 * Not every pending run reaches that panel. One that filled no field and
 * proposed no tag has nothing to compare, so it is drawn as a plain notice
 * with a single acknowledgement — the panel's framing and its refusal button
 * would imply a decision that does not exist.
 */
export function SummaryDecision({
    current,
    candidate,
    currentTags,
    onAccept,
    onDismiss,
    isAccepting,
    isDismissing,
}: {
    current: MeetingSummaryArtifact;
    candidate: MeetingSummaryArtifact;
    currentTags: string[];
    onAccept: (fields: MeetingSummaryFieldName[], tags: string[]) => void;
    onDismiss: () => void;
    isAccepting: boolean;
    isDismissing: boolean;
}) {
    const canUpdate = usePermission([PERMISSIONS.BOARD_MEETING_UPDATE]);

    // The fields a decision can actually be made about: the run filled these
    // and they hold something. A field that came back empty is not offered —
    // the server would merge it as a failed field and keep whatever is stored,
    // so a tick there would look like an action and change nothing.
    const offered = useMemo(
        () =>
            SUMMARY_FIELDS.map((field) => ({
                field,
                reading: readField(candidate, field.name, field.isList),
                stored: readField(current, field.name, field.isList),
            })).filter(
                ({ field, reading }) =>
                    field.name !== "suggested_tags" &&
                    reading.isFilled &&
                    !isEmptyValue(reading.value),
            ),
        [candidate, current],
    );

    const allFields = useMemo(
        () => offered.map(({ field }) => field.name),
        [offered],
    );

    const baselineTags = useMemo(
        () => proposedTagSlugs(candidate, currentTags),
        [candidate, currentTags],
    );

    // The labels the run gave its proposed tags. A tag the registry does not
    // have yet is not in the options endpoint, so this is the only place its
    // Persian name reaches the panel — without it a brand-new tag would be
    // shown to the person as the English slug they are being asked to keep.
    const proposedNames = useMemo(
        () => proposedTagNames(readField(candidate, "suggested_tags", true).value),
        [candidate],
    );

    /**
     * Whether the run's tag set differs from what the meeting already carries.
     *
     * A run that proposed nothing, or proposed exactly the tags already on the
     * record, leaves the picker showing every box ticked and nothing to decide.
     * The section is withheld in that case rather than drawn as a list whose
     * only honest summary is «بدون تغییر».
     */
    const tagSetChanged = !(
        baselineTags.length === currentTags.length &&
        baselineTags.every((slug) => currentTags.includes(slug))
    );

    /**
     * Which run these selections belong to.
     *
     * Identity is the *run*, not the object. Comparing object references looked
     * equivalent and was not: every refetch of the meeting hands the panel a
     * brand-new `summary.pending` object, so a reference check fired on each
     * one and threw the selection away — which made «هیچ‌کدام» look like it did
     * nothing, because the next refetch quietly ticked everything again.
     * `generated_at` is stamped once per run, so it survives a refetch and
     * changes only when the person is looking at a genuinely new proposal.
     */
    const runId = [
        candidate.generated_at ?? "",
        candidate.provider ?? "",
        candidate.model ?? "",
    ].join("|");

    const [selection, setSelection] = useState<{
        runId: string;
        fields: MeetingSummaryFieldName[];
        tags: string[];
    } | null>(null);

    // A selection belonging to another run is not a selection for this one —
    // its field names may not even exist here. Reinterpreting the stored value
    // against the run id is why there is no reset effect: there is no state to
    // reset, only a value that is either about this run or about none.
    const accepted = selection?.runId === runId ? selection.fields : allFields;
    const tags = selection?.runId === runId ? selection.tags : baselineTags;

    function update(next: {
        fields?: MeetingSummaryFieldName[];
        tags?: string[];
    }) {
        setSelection({
            runId,
            fields: next.fields ?? accepted,
            tags: next.tags ?? tags,
        });
    }

    const changedTags = tags.filter((slug) => !currentTags.includes(slug));
    const droppedTags = currentTags.filter((slug) => !tags.includes(slug));

    /**
     * Whether there is anything here to accept at all.
     *
     * A run can finish with no field filled and no tag proposed — it says so in
     * its own `error` — and then the only honest action is to close the
     * question. Offering a save button for a proposal with nothing in it asks
     * a person to click "save" to achieve no change.
     */
    // Compared by value, not by reference: `baselineTags` is a fresh array
    // every render, so `!==` would be true always and the panel would offer a
    // save button for a proposal that had nothing in it.
    const hasSomethingToAccept = offered.length > 0 || tagSetChanged;

    /**
     * A run that proposed nothing is a notice, not a decision.
     *
     * This state used to render through the panel below, titled «پیشنهاد تازه»
     * and offering a refusal button — which dressed a failed or empty run up
     * as a proposal and made the only reachable action read as a judgement
     * about content that does not exist. The run is still there to be
     * acknowledged, so the action stays; what goes is the framing and the
     * warning tone, which belong to a real comparison.
     *
     * The reason is the candidate's own, not the row's: on a review run the
     * row is untouched, so `summary.error` would be a previous state talking.
     */
    if (!hasSomethingToAccept) {
        return (
            <Alert>
                <IconAlertCircle className="text-muted-foreground" />

                <AlertTitle>{t("boardMeetings.decision.emptyTitle")}</AlertTitle>

                <AlertDescription>
                    <p>
                        {reasonText(candidate.error) ??
                            t("boardMeetings.decision.emptyFallback")}
                    </p>
                    <p>{t("boardMeetings.decision.retry")}</p>
                </AlertDescription>

                <AlertAction>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onDismiss}
                        disabled={!canUpdate || isAccepting || isDismissing}
                    >
                        {isDismissing
                            ? t("boardMeetings.decision.closing")
                            : t("common.close")}
                    </Button>
                </AlertAction>
            </Alert>
        );
    }

    return (
        <Alert className="border-warning/40 bg-warning/5">
            <IconHash className="text-warning" />
            <AlertTitle>{t("boardMeetings.decision.title")}</AlertTitle>
            <AlertDescription>
                {t("boardMeetings.decision.description")}
            </AlertDescription>

            <div className="col-start-2 flex flex-col gap-4">
                {offered.length > 0 && (
                    <FieldSet>
                        <LegendRow legend={t("boardMeetings.decision.fieldsLegend")}>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => update({ fields: allFields })}
                                disabled={!canUpdate}
                            >
                                {t("boardMeetings.decision.selectAll")}
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => update({ fields: [] })}
                                disabled={!canUpdate}
                            >
                                {t("boardMeetings.decision.selectNone")}
                            </Button>
                        </LegendRow>

                        <div className="flex flex-col gap-3">
                            {offered.map(({ field, reading, stored }) => (
                                <FieldDecisionRow
                                    key={field.name}
                                    config={field}
                                    proposed={reading.value}
                                    stored={stored.value}
                                    hasStored={stored.isFilled}
                                    checked={accepted.includes(field.name)}
                                    onToggle={(on) =>
                                        update({
                                            fields: on
                                                ? [...accepted, field.name]
                                                : accepted.filter(
                                                      (f) => f !== field.name,
                                                  ),
                                        })
                                    }
                                    disabled={!canUpdate}
                                />
                            ))}
                        </div>
                    </FieldSet>
                )}

                {tagSetChanged && (
                    <>
                        <Separator />

                        <TagDecision
                            tags={tags}
                            currentTags={currentTags}
                            proposedNames={proposedNames}
                            onToggle={(slug, on) =>
                                update({
                                    tags: on
                                        ? [...tags, slug]
                                        : tags.filter((s) => s !== slug),
                                })
                            }
                            onAll={() => update({ tags: baselineTags })}
                            onNone={() => update({ tags: [] })}
                            disabled={!canUpdate}
                        />
                    </>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-muted-foreground text-xs">
                        {changedTags.length === 0 && droppedTags.length === 0
                            ? t("boardMeetings.decision.tagsUnchanged")
                            : [
                                  changedTags.length > 0
                                      ? t("boardMeetings.decision.tagsAdded", {
                                            count: changedTags.length.toLocaleString("fa-IR"),
                                        })
                                      : null,
                                  droppedTags.length > 0
                                      ? t("boardMeetings.decision.tagsRemoved", {
                                            count: droppedTags.length.toLocaleString("fa-IR"),
                                        })
                                      : null,
                              ]
                                  .filter(Boolean)
                                  .join("، ")}
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                        {/* Always offered, even when accepting would decide
                            something: refusing the whole proposal is a normal
                            outcome and used to be reachable only by unticking
                            every box, which reads as a decision rather than a
                            refusal. */}
                        <Button
                            variant="outline"
                            onClick={onDismiss}
                            disabled={!canUpdate || isAccepting || isDismissing}
                        >
                            {isDismissing
                                ? t("boardMeetings.decision.closing")
                                : t("boardMeetings.decision.dismiss")}
                        </Button>
                        <Button
                            onClick={() => onAccept(accepted, tags)}
                            disabled={!canUpdate || isAccepting || isDismissing}
                        >
                            {!isAccepting && (
                                <IconCheck data-icon="inline-start" />
                            )}
                            {isAccepting
                                ? t("boardMeetings.decision.registering")
                                : t("boardMeetings.decision.register")}
                        </Button>
                    </div>
                </div>
            </div>
        </Alert>
    );
}
