import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/use-auth";
import {
    RUN_PROGRESS_EVENT,
    runStepOf,
    type RunProgress,
} from "./types";
import { getEcho } from "./echo";
import { aiKeys } from "@/lib/query-keys";

/**
 * Which agents are running right now, for whoever asks.
 *
 * A run's progress is scratch state — true while it happens and meaningless
 * afterwards — but it is no longer *private* to the page that started it. A
 * summary run started on a meeting's page is exactly the thing an administrator
 * opening Settings wants to see, and tag consolidation is the same question in
 * another feature: "is the model being asked, and by whom".
 *
 * So the live map lives in the query cache rather than in component state. The
 * subscription below is mounted once by the shell, which means a page that was
 * never opened still knows a run is under way, and a page that unmounts does not
 * take the knowledge with it. Entries are dropped when their run reports a
 * terminal state; nothing here is persisted, so a reload starts from "nothing
 * running", which is the honest answer for a browser that has not yet heard an
 * event.
 *
 * The channel is the user's own (`users.{id}.runs`), which is what makes this
 * their activity rather than everybody's: a run somebody else started is not
 * this user's to see.
 */
export interface AgentActivity {
    /** The map key: the subject (`board-meeting:42`), or the agent when the run names no subject. */
    key: string;
    /** The agent registry key this run belongs to. */
    agentKey: string;
    runId: string;
    state: RunProgress["state"];
    /** The latest step key this run reported, or null before any. */
    step: string | null;
    /** Which feature started it, as the run's channel names it. */
    channel: string;
    subject: RunProgress["subject"];
    startedAt: string;
    /** The model name the run reported, when it named one. */
    model: string | null;
}

/**
 * One entry per run subject — `board-meeting:42` — not per agent.
 *
 * A bulk queues hundreds of summary runs at once, and "the summary agent is
 * running" is not enough to draw a list with: the list asks per row, and every
 * row needs its own answer. So the map is keyed by what the run is about, and
 * the per-agent rollup the Settings page wants is derived from it rather than
 * stored beside it.
 */
export type ActivityMap = Readonly<Record<string, AgentActivity>>;

/**
 * Which agent a run belongs to, or null when it belongs to none.
 *
 * A run's subject names the thing it is about — a summary run's subject is
 * `board-meeting` — so the agent is read off the feature that started it. This
 * is a client-side mapping because the registry key is a client-side idea:
 * agents are addressed by key here, and the server's subject vocabulary belongs
 * to the feature (see `RunSubject`).
 *
 * The provider probe is deliberately unmapped: it is a registry check rather
 * than an agent doing work, and it already has its own row action in Settings.
 */
const CHANNEL_AGENT: Readonly<Record<string, string>> = {
    "board-meetings": "board-meeting.summary",
    tags: "tagging.consolidate",
    "tag-suggestions": "tagging.suggest",
};

export function agentKeyOfRun(progress: RunProgress): string | null {
    return CHANNEL_AGENT[progress.channel] ?? null;
}

/**
 * The key an activity entry is filed under: the run's subject when it names
 * one, its agent otherwise.
 *
 * The subject is what a list needs, and a run that names no subject is about
 * its agent as a whole — a provider probe, say — so falling back to the agent
 * key keeps one map answering both questions.
 */
export function activityKeyOfRun(progress: RunProgress): string | null {
    const agent = agentKeyOfRun(progress);

    if (agent === null) {
        return null;
    }

    const subject = progress.subject;

    return subject == null ? agent : `${subject.type}:${subject.id}`;
}

/** The entry for one subject, for a page that already knows what it is looking at. */
export function activityOfSubject(
    activity: ActivityMap,
    type: string,
    id: string | number,
): AgentActivity | null {
    return activity[`${type}:${id}`] ?? null;
}

/**
 * Record one event into the map.
 *
 * A terminal state removes the entry rather than keeping it: the durable record
 * is what a person reads after the fact, and a map that grew a tombstone per run
 * would put «پایان‌یافته» badges on rows nobody is waiting for.
 */
export function applyRunToActivity(
    current: ActivityMap | undefined,
    progress: RunProgress,
    now: string,
): ActivityMap {
    const key = activityKeyOfRun(progress);

    if (key === null) {
        return current ?? {};
    }

    const agentKey = CHANNEL_AGENT[progress.channel];

    if (agentKey === undefined) {
        return current ?? {};
    }

    const existing = current?.[key];
    const continuing = existing?.runId === progress.run_id;

    if (progress.state === "finished" || progress.state === "failed") {
        if (existing === undefined) {
            return current ?? {};
        }

        const next = { ...current };

        delete next[key];

        return next;
    }

    const reported = progress.context["model"];
    const step = runStepOf(progress)?.step ?? null;

    return {
        ...current,
        [key]: {
            key,
            agentKey,
            runId: progress.run_id,
            state: progress.state,
            // A state transition carries no step; keeping the last one means the
            // badge keeps saying what is happening instead of blanking out.
            step: continuing ? (step ?? existing.step) : step,
            channel: progress.channel,
            subject: progress.subject,
            startedAt: continuing ? existing.startedAt : now,
            model:
                typeof reported === "string"
                    ? reported
                    : continuing
                      ? existing.model
                      : null,
        },
    };
}

/**
 * Keeps `aiKeys.activity()` current for the whole app. Mounted once by the
 * shell; returns nothing on purpose so no page is tempted to subscribe again —
 * two listeners on one channel means two cache writes per event and an unmount
 * that can silence the other.
 */
export function RunActivityListener() {
    const { user } = useAuth();
    const queryClient = useQueryClient();

    useEffect(() => {
        if (!user) {
            return;
        }

        const echo = getEcho();

        if (!echo) {
            return;
        }

        const channel = echo.private(`users.${user.id}.runs`);

        const onEvent = (progress: RunProgress): void => {
            if (agentKeyOfRun(progress) === null) {
                return;
            }

            queryClient.setQueryData<ActivityMap>(
                aiKeys.activity(),
                (current) =>
                    applyRunToActivity(
                        current,
                        progress,
                        new Date().toISOString(),
                    ),
            );
        };

        channel.listen(RUN_PROGRESS_EVENT, onEvent);

        return () => {
            // Shared with the page hooks: Echo returns one channel object per
            // name, so leaving it - or stopping the event without the callback
            // - would unsubscribe the other listeners as well.
            channel.stopListening(RUN_PROGRESS_EVENT, onEvent);
        };
    }, [user, queryClient]);

    return null;
}

/**
 * One entry per agent that has anything running, newest run winning.
 *
 * The Settings page lists agents and asks "is this one busy, and since when",
 * which is a different question from the per-subject map a list asks. Derived
 * rather than stored a second time, so the two can never disagree about what
 * is running.
 */
export function agentActivityRollup(
    activity: ActivityMap,
): Record<string, AgentActivity> {
    const rollup: Record<string, AgentActivity> = {};

    for (const run of Object.values(activity)) {
        const agent = run.agentKey;
        const seen = rollup[agent];

        // The earliest start wins, so the badge counts from the moment this
        // agent first went busy rather than restarting with every new row.
        if (seen === undefined || run.startedAt < seen.startedAt) {
            rollup[agent] = run;
        }
    }

    return rollup;
}

/** Every run currently under way for this user, keyed by subject or agent. */
export function useAgentActivity(): ActivityMap {
    const { data } = useQuery({
        queryKey: aiKeys.activity(),
        queryFn: () => ({}) as ActivityMap,
        staleTime: Infinity,
        gcTime: Infinity,
    });

    return data ?? {};
}
