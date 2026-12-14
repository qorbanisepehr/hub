import { useState } from "react";
import { toast } from "sonner";

import { useRunProgressChannel } from "@/lib/realtime/use-run-progress-channel";
import { getApiError } from "@/lib/error-utils";
import { t } from "@/lib/i18n";
import { useTestAiProvider } from "./use-ai";
import type { AiProviderDto } from "../types";

/**
 * The provider connection probe, start to finish.
 *
 * The POST only says the job was queued — the probe's *outcome* comes back
 * later as a run event on the personal `ai` channel. Reporting success on
 * the POST is what once made an unreachable gateway look reachable, so this
 * hook owns both halves: it fires the request, remembers which run each
 * row is waiting on, and settles the row when that run's event arrives.
 *
 * The map is keyed by provider name and holds the run id, so a row keeps
 * its spinner until the *answer* arrives and a second press on it is
 * refused while one is out — even when several rows are probing at once.
 */
export function useProviderTestRun() {
    const test = useTestAiProvider();

    // The run each row is waiting on, so the row keeps its spinner until the
    // *answer* arrives and a second press on it is refused while one is out.
    const [testingRuns, setTestingRuns] = useState<
        ReadonlyMap<string, string>
    >(new Map());

    const settleRun = (provider: string) =>
        setTestingRuns((previous) => {
            const next = new Map(previous);

            next.delete(provider);

            return next;
        });

    // The probe's outcome comes back as a run event, not as the POST's
    // response - the POST only says the job was queued. Reporting success on
    // it is what once made an unreachable gateway look reachable.
    useRunProgressChannel((progress) => {
        if (
            progress.channel !== "ai" ||
            progress.subject?.type !== "ai-provider"
        ) {
            return;
        }

        const provider = String(progress.subject.id);

        if (testingRuns.get(provider) !== progress.run_id) {
            return;
        }

        const reason = progress.context["reason"];
        const model = progress.context["model"];

        if (progress.state === "finished") {
            toast.success(
                typeof model === "string"
                    ? t("ai.test.succeededWithModel", { model })
                    : t("ai.test.succeeded"),
            );
            settleRun(provider);
        } else if (progress.state === "failed") {
            // The vendor's own reason is the whole point of the button, so it
            // is shown verbatim rather than replaced with a generic
            // "connection failed". The queued job falls back to its own copy
            // when the worker died without one.
            toast.error(
                typeof reason === "string" && reason !== ""
                    ? reason
                    : t("ai.test.failed"),
            );
            settleRun(provider);
        }
    }, "ai");

    const testProvider = (provider: AiProviderDto) => {
        test.mutate(
            { name: provider.name },
            {
                onSuccess: (runId) =>
                    setTestingRuns((previous) =>
                        new Map(previous).set(provider.name, runId),
                    ),
                onError: (error) => toast.error(getApiError(error)),
            },
        );
    };

    const isTesting = (provider: AiProviderDto): boolean =>
        (test.isPending && test.variables?.name === provider.name) ||
        testingRuns.has(provider.name);

    return { testProvider, isTesting };
}
