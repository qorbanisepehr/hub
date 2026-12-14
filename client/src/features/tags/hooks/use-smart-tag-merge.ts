import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { useRunProgressChannel } from "@/lib/realtime/use-run-progress-channel";
import {
    runProgressDetailOf,
    type RunProgressDetail,
} from "@/lib/realtime/types";
import { t } from "@/lib/i18n";
import { getApiError } from "@/lib/error-utils";
import { fetchTagMergeProposal } from "../api";
import { tagRunFailureText } from "../run-failure";
import {
    isRunState,
    type AcceptTagMergeGroup,
    type TagDto,
    type TagMergeFocus,
    type TagMergeProposalDto,
    type TagMergeProposalResponse,
} from "../types";
import { useAcceptTagMerges, useProposeTagMerges } from "./use-tags";

/**
 * The smart-merge flow: ask → run → proposal → decide.
 *
 * Consolidation lives beside the tag CRUD, not inside it: the proposal is an
 * answer the server computes on demand and the client holds until the person
 * decides, so there is nothing here to load on mount. Everything the section
 * needs to render the ask dialog, the proposal dialog and the pending alert
 * is returned here.
 *
 * The live list is passed in (not re-fetched) because the one thing this
 * flow needs from it — "has the vocabulary changed since the proposal was
 * stamped" — is the same list the table is showing.
 */
export function useSmartTagMerge(tags: readonly TagDto[]) {
    const [mergeOpen, setMergeOpen] = useState(false);
    const [proposal, setProposal] = useState<TagMergeProposalDto | null>(null);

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

    const propose = useProposeTagMerges();
    const accept = useAcceptTagMerges();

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
    const applyProposal = useCallback(
        (result: TagMergeProposalResponse["data"]) => {
            if (isRunState(result)) {
                // The worker says finished but the answer is not readable yet
                // (a cache write racing the event): stay in "waiting" rather
                // than showing an empty proposal.
                if (result.state === "failed") {
                    setPendingMergeRun(null);
                    setMergeStep(null);
                    toast.error(result.message ?? t("tags.proposeFailed"));
                }

                return;
            }

            setPendingMergeRun(null);
            setMergeStep(null);
            setProposal(result);
            setMergeOpen(true);
        },
        [],
    );

    /**
     * Read one run's answer. `quiet` silences the error toast for the poll:
     * a read that fails every five seconds should not toast every five seconds.
     */
    const loadProposal = useCallback(
        async (runId: string, quiet = false) => {
            try {
                const { data } = await fetchTagMergeProposal(runId);

                applyProposal(data.data);
            } catch (error) {
                if (!quiet) {
                    toast.error(getApiError(error) ?? t("tags.proposeFailed"));
                }
            }
        },
        [applyProposal],
    );

    const loadProposalRef = useRef(loadProposal);
    loadProposalRef.current = loadProposal;

    // Polling fallback: without Reverb the run's event never arrives, and a
    // dropped event leaves the same spinner. While a run is pending, read its
    // cache every few seconds; a live event clears `pendingMergeRun` first and
    // this stops on its own.
    useEffect(() => {
        if (pendingMergeRun === null) {
            return;
        }

        const timer = window.setInterval(() => {
            void loadProposalRef.current(pendingMergeRun, true);
        }, 5_000);

        return () => window.clearInterval(timer);
    }, [pendingMergeRun]);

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
            void loadProposal(progress.run_id);
        } else if (progress.state === "failed") {
            setPendingMergeRun(null);
            setMergeStep(null);

            const context = progress.context;

            toast.error(tagRunFailureText(context, "tags.proposeFailed"));
        } else {
            // A step event: "segment 2 of 4" or the reconcile pass. Kept as
            // the whole context, not the bare step key, because a segmented
            // run's movement is in the counts.
            setMergeStep(runProgressDetailOf(progress));
        }
    }, "tags");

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
            ...tags.map((tag) => {
                const updatedAt = (tag as { updated_at?: unknown }).updated_at;

                return typeof updatedAt === "string"
                    ? Date.parse(updatedAt) / 1000
                    : 0;
            }),
        );

        return newest > stamp;
    }, [proposal, tags]);

    const rerunMerge = () => {
        if (mergeFocus !== null) {
            startMerge(mergeFocus);
        }
    };

    const proposing = propose.isPending || pendingMergeRun !== null;

    // Apply the groups the person kept from the proposal. Toasts and cache
    // invalidation live on the mutation hook; the only flow-local concern is
    // closing the proposal dialog once the server agrees.
    const applyGroups = (groups: AcceptTagMergeGroup[]) => {
        accept.mutate({ groups }, {
            onSuccess: () => setMergeOpen(false),
        });
    };

    return {
        askOpen,
        setAskOpen,
        mergeOpen,
        setMergeOpen,
        proposal,
        mergeFocus,
        mergeStep,
        pendingMergeRun,
        // The POST phase only, for the ask dialog's submit button; the toolbar
        // button uses `proposing`, which also covers the run phase.
        isProposing: propose.isPending,
        proposing,
        isAccepting: accept.isPending,
        startMerge,
        rerunMerge,
        isProposalStale,
        applyGroups,
    };
}
