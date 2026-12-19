import { useState } from "react";
import { getRouteApi } from "@tanstack/react-router";
import IconBrain from "@tabler/icons-react/icons/IconBrain";
import IconCpu from "@tabler/icons-react/icons/IconCpu";
import IconRobot from "@tabler/icons-react/icons/IconRobot";

import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useListView } from "@/components/data-table/list-view";
import { useDataTableUrlState } from "@/hooks/use-data-table-page";
import {
    useAiAgents,
    useAiProviders,
    useDeleteAiProvider,
    useMakeAiProviderDefault,
    useUpdateAiAgentBinding,
    useProviderTestRun,
} from "@/features/ai/hooks";
import { AiActivityDialog } from "@/features/ai/components/ai-activity-dialog";
import { AiAgentDialog } from "@/features/ai/components/ai-agent-dialog";
import { AiProviderDialog } from "@/features/ai/components/ai-provider-dialog";
import { AiProviderModelsDialog } from "@/features/ai/components/ai-provider-models-dialog";
import { AiSettingsTiles } from "@/features/ai/components/ai-settings-tiles";
import { AgentsTab } from "@/features/ai/components/agents-tab";
import { ModelsTab } from "@/features/ai/components/models-tab";
import { ProvidersTab } from "@/features/ai/components/providers-tab";
import type { AiProviderCommands, AiAgentCommands } from "@/features/ai/columns";
import type { AiAgentDto, AiProviderDto } from "@/features/ai/types";
import { usePermission } from "@/features/auth/components/permission-guard";
import { agentActivityRollup, useAgentActivity } from "@/lib/realtime/run-activity";
import { PERMISSIONS } from "@/lib/permissions";
import { t } from "@/lib/i18n";

const aiRoute = getRouteApi("/protected/settings/ai");

/** The tab a person is looking at, kept in the URL so a refresh stays put. */
type AiTab = "providers" | "models" | "agents";

const isAiTab = (value: unknown): value is AiTab =>
    value === "providers" || value === "models" || value === "agents";

/**
 * The AI console (R3): bring-your-own-key providers, their models, and what
 * each registered agent is bound to.
 *
 * Three tabs rather than one long page, because these are three questions a
 * person arrives with — "is my gateway reachable", "which models may I pick",
 * "what does each agent use" — and a single scroll mixed them. The tab lives
 * in the URL (`?tab=`), so a link into a problem keeps pointing at it.
 *
 * The models tab is the flat, registry-wide list rather than only a
 * per-provider drawer. A model's identity is the (provider, name) pair, so
 * "where is model X" is a question the list has to be able to answer; the
 * drawer remains the place a provider's set is edited.
 *
 * The section is the switchboard: it owns the tab, the two shared lists and
 * their URL state, the row commands and the dialogs those commands open.
 * Each table's wiring lives in its tab; the connection-probe machine lives
 * in `useProviderTestRun`.
 */
export function AiSettingsSection() {
    const canManage = usePermission([PERMISSIONS.AI_PROVIDER_MANAGE]);

    const search = aiRoute.useSearch() as Record<string, unknown> & {
        tab?: unknown;
    };
    const navigate = aiRoute.useNavigate();

    const tab: AiTab = isAiTab(search.tab) ? search.tab : "providers";
    const selectTab = (next: string) => {
        if (!isAiTab(next) || next === tab) {
            return;
        }

        void navigate({ search: (prev) => ({ ...prev, tab: next }) });
    };

    const providersUrl = useDataTableUrlState({
        search,
        navigate,
        urlState: {
            globalFilter: { enabled: true, key: "filter" },
        },
    });

    const providersView = useListView({ search, navigate, key: "view" });
    const agentsView = useListView({ search, navigate, key: "ai_view" });

    const agentsUrl = useDataTableUrlState({
        search,
        navigate,
        urlState: {
            pagination: { pageKey: "ai_page", pageSizeKey: "ai_per_page" },
            sorting: { sortKey: "ai_sort", orderKey: "ai_order" },
            globalFilter: { enabled: true, key: "ai_filter" },
        },
    });

    // The two shared lists: the tabs render them, and the tiles, the models
    // drawer and the binding dialog read them too. The models tab owns its
    // own flat list — nobody else asks for it.
    const {
        data: providersData,
        isLoading: providersLoading,
        isError: providersError,
        isFetching: providersFetching,
        refetch: refetchProviders,
    } = useAiProviders({
        page: providersUrl.pagination.pageIndex + 1,
        per_page: providersUrl.pagination.pageSize,
        sort: providersUrl.activeSort?.id,
        order: providersUrl.activeSort?.desc ? "desc" : "asc",
        filter: providersUrl.globalFilter || undefined,
    });

    const {
        data: agentsData,
        isLoading: agentsLoading,
        isError: agentsError,
        isFetching: agentsFetching,
        refetch: refetchAgents,
    } = useAiAgents({
        page: agentsUrl.pagination.pageIndex + 1,
        per_page: agentsUrl.pagination.pageSize,
        sort: agentsUrl.activeSort?.id,
        order: agentsUrl.activeSort?.desc ? "desc" : "asc",
        filter: agentsUrl.globalFilter || undefined,
    });

    const removeProvider = useDeleteAiProvider();
    const makeDefault = useMakeAiProviderDefault();
    const bindAgent = useUpdateAiAgentBinding();
    const { testProvider, isTesting } = useProviderTestRun();

    const [providerDialog, setProviderDialog] = useState<{
        open: boolean;
        provider: AiProviderDto | null;
    }>({ open: false, provider: null });
    const [modelsProvider, setModelsProvider] = useState<AiProviderDto | null>(
        null,
    );
    const [bindingAgent, setBindingAgent] = useState<AiAgentDto | null>(null);
    const [activityOpen, setActivityOpen] = useState(false);

    const openCreateProvider = () =>
        setProviderDialog({ open: true, provider: null });

    const openEditProvider = (provider: AiProviderDto) =>
        setProviderDialog({ open: true, provider });

    const providers = providersData?.data ?? [];
    const agents = agentsData?.data ?? [];
    const defaultProvider = providers.find((provider) => provider.is_default);

    // Settings asks per agent, not per row: one summary batch queues dozens of
    // meetings, and all of them are the same agent being busy.
    const liveActivity = useAgentActivity();
    const agentActivity = agentActivityRollup(liveActivity);
    const runningAgents = Object.keys(agentActivity).length;

    const providerCommands: AiProviderCommands = {
        isTesting,
        onTest: testProvider,
        onEdit: openEditProvider,
        onManageModels: setModelsProvider,
        onMakeDefault: (name) => makeDefault.mutate(name),
        makeDefaultPending: makeDefault.isPending,
        onDelete: (name) => removeProvider.mutate(name),
        deletePending: removeProvider.isPending,
    };

    const agentCommands: AiAgentCommands = {
        onManageBinding: setBindingAgent,
        onResetBinding: (agent) =>
            bindAgent.mutate({
                key: agent.key,
                payload: { provider: null, model: null },
            }),
        resetPending: bindAgent.isPending,
    };

    return (
        <div className="grid gap-6">
            <AiSettingsTiles
                providers={providers}
                agents={agents}
                runningAgents={runningAgents}
                onOpenActivity={() => setActivityOpen(true)}
            />

            <Tabs value={tab} onValueChange={selectTab}>
                <TabsList>
                    <TabsTrigger value="providers">
                        <IconBrain className="size-4" />
                        {t("ai.tabs.providers")}
                    </TabsTrigger>
                    <TabsTrigger value="models">
                        <IconCpu className="size-4" />
                        {t("ai.tabs.models")}
                    </TabsTrigger>
                    <TabsTrigger value="agents">
                        <IconRobot className="size-4" />
                        {t("ai.tabs.agents")}
                        {runningAgents > 0 && (
                            <Badge variant="info" className="ms-1">
                                {runningAgents.toLocaleString("fa-IR")}
                            </Badge>
                        )}
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="providers">
                    <ProvidersTab
                        providers={providers}
                        meta={providersData?.meta}
                        isLoading={providersLoading}
                        isError={providersError}
                        isFetching={providersFetching}
                        refetch={refetchProviders}
                        url={providersUrl}
                        view={providersView.view}
                        onViewChange={providersView.setView}
                        canManage={canManage}
                        commands={providerCommands}
                        defaultProvider={defaultProvider}
                        onCreate={openCreateProvider}
                    />
                </TabsContent>

                <TabsContent value="models">
                    <ModelsTab
                        providers={providers}
                        canManage={canManage}
                        onManage={setModelsProvider}
                    />
                </TabsContent>

                <TabsContent value="agents">
                    <AgentsTab
                        agents={agents}
                        meta={agentsData?.meta}
                        isLoading={agentsLoading}
                        isError={agentsError}
                        isFetching={agentsFetching}
                        refetch={refetchAgents}
                        url={agentsUrl}
                        view={agentsView.view}
                        onViewChange={agentsView.setView}
                        canManage={canManage}
                        commands={agentCommands}
                        agentActivity={agentActivity}
                        defaultProvider={defaultProvider}
                    />
                </TabsContent>
            </Tabs>

            <AiActivityDialog
                open={activityOpen}
                onOpenChange={setActivityOpen}
                agents={agents}
                activity={liveActivity}
            />

            <AiProviderDialog
                open={providerDialog.open}
                onOpenChange={(open) =>
                    setProviderDialog((s) => ({ ...s, open }))
                }
                provider={providerDialog.provider}
            />

            {modelsProvider && (
                <AiProviderModelsDialog
                    open
                    onOpenChange={(open) => {
                        if (!open) {
                            setModelsProvider(null);
                        }
                    }}
                    // The list is the source of truth for the models, not the
                    // row captured when the dialog opened: a model added or
                    // deleted elsewhere must be visible here too.
                    provider={
                        providers.find((p) => p.name === modelsProvider.name) ??
                        modelsProvider
                    }
                />
            )}

            {bindingAgent && (
                <AiAgentDialog
                    open
                    onOpenChange={(open) => {
                        if (!open) {
                            setBindingAgent(null);
                        }
                    }}
                    // Re-read through the list so a binding made in this dialog
                    // is reflected the next time it opens.
                    agent={
                        agents.find((a) => a.key === bindingAgent.key) ??
                        bindingAgent
                    }
                    providers={providers}
                />
            )}
        </div>
    );
}
