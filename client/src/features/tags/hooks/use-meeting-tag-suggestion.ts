import { useEffect, useRef, useState } from "react";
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
import { tagRunFailureText } from "../run-failure";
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

    // Read the answer for one run and settle. Shared by the event path and
    // the poll below, so both end the flow exactly the same way.
    const settle = (runId: string): void => {
        read.mutate(runId, {
            onSuccess: (result) => {
                if (result.state === "finished") {
                    setPendingRun(null);
                    setStep(null);
                    onSuggested(result.tags);

                    return;
                }

                if (result.state === "failed") {
                    setPendingRun(null);
                    setStep(null);
                    toast.error(
                        tagRunFailureText(
                            { ...result },
                            "boardMeetings.tags.suggestFailed",
                        ),
                    );
                }

                // Anything else is a cache write racing the event or a poll
                // before the worker started: stay pending and ask again.
            },
        });
    };

    const settleRef = useRef(settle);
    settleRef.current = settle;

    // Polling fallback: a deployment without Reverb never delivers the run's
    // event, and an event that was dropped leaves the same spinner. While a run
    // is pending, read its cache every few seconds; a live event clears
    // `pendingRun` first and this stops on its own.
    useEffect(() => {
        if (pendingRun === null) {
            return;
        }

        const timer = window.setInterval(
            () => settleRef.current(pendingRun),
            5_000,
        );

        return () => window.clearInterval(timer);
    }, [pendingRun]);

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
                settle(progress.run_id);
            } else if (progress.state === "failed") {
                setPendingRun(null);
                setStep(null);

                const context = progress.context;

                toast.error(
                    tagRunFailureText(
                        context,
                        "boardMeetings.tags.suggestFailed",
                    ),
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
