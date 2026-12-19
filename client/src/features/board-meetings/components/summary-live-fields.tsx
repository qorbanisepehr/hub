import IconCheck from "@tabler/icons-react/icons/IconCheck";

import { Skeleton } from "@/components/ui/skeleton";
import { t } from "@/lib/i18n";

import { SUMMARY_FIELDS, type SummaryFieldConfig } from "../summary-copy";

/**
 * The fields a run is writing, shown as they are being written.
 *
 * A summary run is a schema-bound answer, so there is no "half of a field" to
 * show: what a waiting person can honestly be told is *which* fields are being
 * written, and — once the storing step settles the run — which of them the
 * answer actually carried. That is the whole resolution a field has here:
 * `ready` or still `writing`, never a fake percentage, and a field the model
 * was instructed to leave blank is *settled* as such rather than held spinning
 * for ever.
 *
 * Everything here is scratch state by construction: the moment the run's
 * terminal event invalidates the row's query, the real values replace this
 * block wholesale. Nothing here is worth persisting, and nothing here survives
 * a refresh — which is exactly what the nudge-not-truth design intends for
 * anything that arrived over a websocket.
 *
 * `aria-live="polite"` on the list because the settle from "writing" to
 * "ready" is the state change a waiting person is waiting on, not one that
 * should steal focus or interrupt a screen reader mid-sentence.
 */
export function SummaryLiveFields({
    requested,
    filled,
}: {
    /**
     * The field names this run was asked for, as the run's own events name
     * them. Null (or empty) means a full run — or a run whose events have not
     * arrived yet, which on a freshly loaded page is the same honest answer:
     * everything is being written until an event says otherwise.
     */
    requested: readonly string[] | null;
    /** The fields the storing step said the answer carried, by wire name. */
    filled: readonly string[];
}) {
    // The tag proposal is not a content section — the reading sections exclude
    // it for the same reason: a proposal is not the meeting's tagging — so the
    // live half of the tab excludes it too, and the block can never promise a
    // section the finished state will not show.
    const fields = SUMMARY_FIELDS.filter(
        (field) =>
            field.name !== "suggested_tags" &&
            (requested === null ||
                requested.length === 0 ||
                requested.includes(field.name)),
    );

    const settled = new Set(filled);

    return (
        <div className="flex flex-col gap-5" aria-live="polite">
            {fields.map((field) => (
                <LiveFieldSection
                    key={field.name}
                    field={field}
                    ready={settled.has(field.name)}
                />
            ))}
        </div>
    );
}

/** One field's live section: its heading, its settle state, its skeleton. */
function LiveFieldSection({
    field,
    ready,
}: {
    field: SummaryFieldConfig;
    ready: boolean;
}) {
    const Icon = field.icon;

    return (
        <section className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
                <h4 className="flex items-center gap-1.5 text-sm font-medium">
                    <Icon />
                    {field.label}
                </h4>

                <LiveFieldState ready={ready} />
            </div>

            <LiveFieldSkeleton isList={field.isList} />
        </section>
    );
}

/**
 * One field's settle state, as a quiet word beside the heading.
 *
 * Exported because the reading sections render the same word in their own
 * heading when a run rewrites a field that already has a value — one
 * vocabulary for "this field is being written", wherever it is shown from.
 */
export function LiveFieldState({ ready }: { ready: boolean }) {
    return (
        <span className="text-muted-foreground flex items-center gap-1 text-xs">
            {ready ? (
                <>
                    <IconCheck className="size-3" />
                    {t("boardMeetings.summary.liveReady")}
                </>
            ) : (
                t("boardMeetings.summary.liveWriting")
            )}
        </span>
    );
}

/**
 * The honest shape of "this is being written": blank rows, not text.
 *
 * A list field gets two short rows, a prose field three longer ones — the
 * skeleton says *that* something is coming, never *what* it will say, because
 * inventing a shape for an answer that has not arrived is the one lie this
 * block refuses to tell.
 */
export function LiveFieldSkeleton({ isList }: { isList: boolean }) {
    return (
        <div className="ps-6">
            {isList ? (
                <div className="flex flex-col gap-1.5">
                    <Skeleton className="h-4 w-3/5" />
                    <Skeleton className="h-4 w-2/5" />
                </div>
            ) : (
                <div className="flex flex-col gap-1.5">
                    <Skeleton className="h-4 w-11/12" />
                    <Skeleton className="h-4 w-4/5" />
                    <Skeleton className="h-4 w-1/2" />
                </div>
            )}
        </div>
    );
}
