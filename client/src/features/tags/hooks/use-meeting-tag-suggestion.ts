import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { useRunProgressChannel } from "@/lib/realtime/use-run-progress-channel";
import {
    runProgressDetailOf,
    type RunProgressDetail,
} from "@/lib/realtime/types";
import { getApiError } from "@/lib/error-utils";
import { t } from "@/lib/i18n";
import { fetchMeetingTagSuggestion, suggestMeetingTags } from "../api";
import type { SuggestedTag } from "../types";

/**
 * The suggestion flow for one meeting: ask → run → pre-ticked suggestions
 * (T10 / دور ۳), shaped on the smart-merge flow it travels beside.
 *
 * The POST only starts a queued run; the run's events say when the answer is
 * readable, and the read is a cache lookup keyed by the run id, never a
 * second model call. What arrives is live slugs from the vocabulary — the
 * server folds echoes and drops inventions before they reach here — and the
 * caller ticks them beside what the meeting already carries. The person's
 * save is the only write this flow ever causes.
 */
export function useMeetingTagSuggestion(
    meetingId: string,
    onSuggested: (tags: SuggestedTag[]) => void,
) {
    const [pendingRun, setPendingRun] = useState<string | null>(null);

    // "segment 2 of 4" while a large vocabulary is read in pieces. Purely
    // presentational — the durable answer is always the run's cache.
    const [step, setStep] = useState<RunProgressDetail | null>(null);

    const suggest = useMutation({
        mutationFn: () =>
            suggestMeetingTags(meetingId).then(
                (response) => response.data.data.run_id,
            ),
        onError: (error) =>
            toast.error(
                getApiError(error) ?? t("boardMeetings.tags.suggestFailed"),
            ),
    });

    const read = useMutation({
        mutationFn: (runId: string) =>
            fetchMeetingTagSuggestion(runId).then(
                (response) => response.data.data,
            ),
    });

    const start = () => {
        setStep(null);

        suggest.mutate(undefined, {
            onSuccess: (runId) => setPendingRun(runId),
        });
    };

    useRunProgressChannel(
        (progress) => {
            if (
                progress.channel !== "tag-suggestions" ||
                progress.run_id !== pendingRun
            ) {
                return;
            }

            if (progress.state === "finished") {
                setPendingRun(null);
                setStep(null);

                read.mutate(progress.run_id, {
                    onSuccess: (result) => {
                        if (result.state === "finished") {
                            onSuggested(result.tags);
                        }

                        // Anything else is a cache write racing the event:
                        // the worker says finished but the answer is not
                        // readable yet — stay quiet rather than showing an
                        // empty suggestion.
                    },
                });
            } else if (progress.state === "failed") {
                setPendingRun(null);
                setStep(null);

                const context = progress.context;
                const reason = context["reason"];

                toast.error(
                    reason === "not_configured"
                        ? t("tags.aiNotConfigured")
                        : reason === "timed_out" &&
                            typeof context["message"] === "string"
                          ? context["message"]
                          : typeof reason === "string" && reason !== ""
                            ? reason
                            : t("boardMeetings.tags.suggestFailed"),
                );
            } else {
                setStep(runProgressDetailOf(progress));
            }
        },
        "tag-suggestions",
    );

    return {
        start,
        step,
        suggesting: suggest.isPending || pendingRun !== null,
    };
}
