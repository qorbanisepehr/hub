import type { QueryClient } from "@tanstack/react-query";

import { getEcho } from "./echo";
import { RUN_PROGRESS_EVENT, type RunProgress } from "./types";

/**
 * One run-progress listener per user channel, shared by every consumer.
 *
 * Echo hands every caller the same channel object per name, but each
 * `channel.listen` still registers a separate callback - and each callback
 * used to invalidate the same queries for the same event. Keeping the one
 * listener here means a single event invalidates an affected query prefix
 * once, then fans the payload out to every mounted consumer, the shell's
 * activity map included.
 *
 * A consumer may narrow which channels it wants invalidated (a tags page only
 * cares about tags runs), but every consumer still receives every event:
 * knowing which subject matters is the consumer's job. The last consumer to
 * leave stops the one listener and leaves the private channel, so no stale
 * `users.{oldId}.runs` subscription survives logout.
 */
export interface RunProgressSubscriber {
    onProgress?: (progress: RunProgress) => void;
    /** Whether an event on this channel should flush the queries it names. */
    invalidatesFor?: (channel: string) => boolean;
}

type EchoClient = NonNullable<ReturnType<typeof getEcho>>;
type RunChannel = ReturnType<EchoClient["private"]>;

interface RunProgressSubscription {
    echo: EchoClient;
    channel: RunChannel;
    queryClient: QueryClient;
    subscribers: Set<RunProgressSubscriber>;
    onEvent: (progress: RunProgress) => void;
}

const subscriptions = new Map<string, RunProgressSubscription>();

/**
 * Attach a consumer to the shared `users.{userId}.runs` subscription.
 *
 * Returns the unsubscribe cleanup. The channel listener is created on the
 * first consumer and stopped when the last one leaves.
 */
export function subscribeToRunProgress(
    userId: number,
    queryClient: QueryClient,
    subscriber: RunProgressSubscriber,
): () => void {
    const channelName = `users.${userId}.runs`;
    let subscription = subscriptions.get(channelName);

    if (subscription === undefined) {
        const echo = getEcho();

        if (echo === null) {
            return () => {};
        }

        const channel = echo.private(channelName);
        const created: RunProgressSubscription = {
            echo,
            channel,
            queryClient,
            subscribers: new Set(),
            onEvent: (progress) => {
                const subscribers = [...created.subscribers];

                // One event, one invalidation per affected channel, no matter
                // how many consumers asked for it.
                if (
                    progress.channel !== "" &&
                    subscribers.some(
                        (candidate) =>
                            candidate.invalidatesFor?.(progress.channel) ??
                            false,
                    )
                ) {
                    void created.queryClient.invalidateQueries({
                        queryKey: [progress.channel],
                    });
                }

                for (const candidate of subscribers) {
                    candidate.onProgress?.(progress);
                }
            },
        };

        channel.listen(RUN_PROGRESS_EVENT, created.onEvent);
        subscriptions.set(channelName, created);
        subscription = created;
    }

    subscription.subscribers.add(subscriber);

    return () => {
        const current = subscriptions.get(channelName);

        if (
            current === undefined ||
            !current.subscribers.delete(subscriber)
        ) {
            return;
        }

        if (current.subscribers.size > 0) {
            return;
        }

        subscriptions.delete(channelName);
        current.channel.stopListening(RUN_PROGRESS_EVENT, current.onEvent);
        current.echo.leaveChannel(channelName);
    };
}
