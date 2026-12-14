import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { aiKeys } from "@/lib/query-keys";
import { getApiError } from "@/lib/error-utils";
import { t } from "@/lib/i18n";
import {
    createAiModel,
    createAiProvider,
    deleteAiModel,
    deleteAiProvider,
    fetchAiAgents,
    fetchAiModels,
    fetchAiProviders,
    makeAiProviderDefault,
    testAiProviderConnection,
    updateAiAgentBinding,
    updateAiModel,
    updateAiProvider,
} from "../api";
import type {
    AiAgentListParams,
    AiAgentBindingPayload,
    AiModelPayload,
    AiProviderListParams,
    CreateAiProviderPayload,
    UpdateAiProviderPayload,
} from "../types";

/**
 * Server-paginated provider list. The params object is the URL-driven state
 * produced by `useDataTableUrlState`, so the query key changes exactly when
 * the URL does — the same contract the tags list follows.
 */
export function useAiProviders(params: AiProviderListParams) {
    return useQuery({
        queryKey: aiKeys.providerList(params as Record<string, unknown>),
        queryFn: async () => {
            const { data } = await fetchAiProviders(params);
            return data;
        },
    });
}

export function useAiAgents(params: AiAgentListParams) {
    return useQuery({
        queryKey: aiKeys.agentList(params as Record<string, unknown>),
        queryFn: async () => {
            const { data } = await fetchAiAgents(params);
            return data;
        },
    });
}

/**
 * The pickable models, for a per-run picker outside Settings.
 *
 * Long-lived on purpose: the registry changes when an administrator changes
 * it, not from one render to the next, and a dropdown that refetches on every
 * keystroke is a dropdown that flickers. `enabled` is the caller's business —
 * the endpoint is behind `ai.provider.view`, so a user without it must not
 * ask, and the picker is hidden for them instead.
 */
export function useAiModels(enabled = true) {
    return useQuery({
        queryKey: aiKeys.models(),
        queryFn: async () => {
            const { data } = await fetchAiModels({ per_page: 200 });
            return data;
        },
        enabled,
        staleTime: 5 * 60 * 1000,
    });
}

/**
 * Every mutation invalidates the whole `ai` namespace.
 *
 * Coarse on purpose, and the coarseness is the point: promoting a provider to
 * default silently demotes another row, and deleting a provider removes the
 * models an agent binding was pointing at. Narrow per-entity keys would have
 * to enumerate those hidden couplings to stay correct, and one missed edge
 * would show a user a provider list that disagrees with itself.
 */
function useInvalidateAi() {
    const queryClient = useQueryClient();

    return (message?: string) => {
        void queryClient.invalidateQueries({ queryKey: aiKeys.all });

        if (message) {
            toast.success(message);
        }
    };
}

export function useCreateAiProvider() {
    const invalidate = useInvalidateAi();

    return useMutation({
        mutationFn: (payload: CreateAiProviderPayload) => createAiProvider(payload),
        onSuccess: () => invalidate(t("ai.toasts.providerCreated")),
    });
}

export function useUpdateAiProvider() {
    const invalidate = useInvalidateAi();

    return useMutation({
        mutationFn: ({
            name,
            payload,
        }: {
            name: string;
            payload: UpdateAiProviderPayload;
        }) => updateAiProvider(name, payload),
        onSuccess: () => invalidate(t("ai.toasts.providerSaved")),
    });
}

export function useDeleteAiProvider() {
    const invalidate = useInvalidateAi();

    return useMutation({
        mutationFn: (name: string) => deleteAiProvider(name),
        onSuccess: () => invalidate(t("ai.toasts.providerDeleted")),
    });
}

export function useMakeAiProviderDefault() {
    const invalidate = useInvalidateAi();

    return useMutation({
        mutationFn: (name: string) => makeAiProviderDefault(name),
        onSuccess: () => invalidate(t("ai.toasts.defaultChanged")),
        onError: (error) => toast.error(getApiError(error)),
    });
}

/**
 * Start a connection probe.
 *
 * Resolves with the run's id as soon as the worker has the job — not with the
 * answer, which arrives later as a `run.progressed` event on the `ai` channel.
 * A success here means "sent", never "reachable": treating the 202 as the
 * verdict is how an unreachable gateway once reported a working connection.
 */
export function useTestAiProvider() {
    return useMutation({
        mutationFn: ({ name, model }: { name: string; model?: string }) =>
            testAiProviderConnection(name, model).then(
                (r) => r.data.data.run_id,
            ),
    });
}

export function useCreateAiModel() {
    const invalidate = useInvalidateAi();

    return useMutation({
        mutationFn: ({
            providerName,
            payload,
        }: {
            providerName: string;
            payload: AiModelPayload;
        }) => createAiModel(providerName, payload),
        onSuccess: () => invalidate(t("ai.toasts.modelAdded")),
        onError: (error) => toast.error(getApiError(error)),
    });
}

export function useUpdateAiModel() {
    const invalidate = useInvalidateAi();

    return useMutation({
        mutationFn: ({
            providerName,
            modelName,
            payload,
        }: {
            providerName: string;
            modelName: string;
            payload: AiModelPayload;
        }) => updateAiModel(providerName, modelName, payload),
        onSuccess: () => invalidate(t("ai.toasts.modelUpdated")),
        onError: (error) => toast.error(getApiError(error)),
    });
}

export function useDeleteAiModel() {
    const invalidate = useInvalidateAi();

    return useMutation({
        mutationFn: ({
            providerName,
            modelName,
        }: {
            providerName: string;
            modelName: string;
        }) => deleteAiModel(providerName, modelName),
        onSuccess: () => invalidate(t("ai.toasts.modelDeleted")),
        onError: (error) => toast.error(getApiError(error)),
    });
}

export function useUpdateAiAgentBinding() {
    const invalidate = useInvalidateAi();

    return useMutation({
        mutationFn: ({
            key,
            payload,
        }: {
            key: string;
            payload: AiAgentBindingPayload;
        }) => updateAiAgentBinding(key, payload),
        onSuccess: () => invalidate(t("ai.toasts.bindingUpdated")),
        onError: (error) => toast.error(getApiError(error)),
    });
}
