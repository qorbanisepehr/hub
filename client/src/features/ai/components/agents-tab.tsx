import IconRefresh from "@tabler/icons-react/icons/IconRefresh";
import IconRobot from "@tabler/icons-react/icons/IconRobot";

import { DataTablePage } from "@/components/data-table/data-table-page";
import { TABLE_AND_CARD_VIEWS } from "@/components/data-table/list-view";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    useDataTable,
    useDataTableUrlState,
} from "@/hooks/use-data-table-page";
import { t } from "@/lib/i18n";
import type { AgentActivity } from "@/lib/realtime/run-activity";
import {
    agentRowActions,
    getAgentColumns,
    type AiAgentCommands,
} from "../columns";
import { AgentCardGrid } from "./agent-card-grid";
import type {
    AiAgentDto,
    AiAgentListResponse,
    AiProviderDto,
} from "../types";

/**
 * The «ایجنت‌ها» tab: what each registered agent is bound to, on the shared
 * table shell. The one column that is not registry data is «اکنون» — the
 * live-activity rollup passed in by the section, so the tab trigger and the
 * headline tiles count the same runs this column shows.
 */
export function AgentsTab({
    agents,
    meta,
    isLoading,
    isError,
    isFetching,
    refetch,
    url,
    view,
    onViewChange,
    canManage,
    commands,
    agentActivity,
    defaultProvider,
}: {
    agents: AiAgentDto[];
    meta?: AiAgentListResponse["meta"];
    isLoading: boolean;
    isError: boolean;
    isFetching: boolean;
    refetch: () => void;
    url: ReturnType<typeof useDataTableUrlState>;
    view: string;
    onViewChange: (mode: string) => void;
    canManage: boolean;
    commands: AiAgentCommands;
    agentActivity: Record<string, AgentActivity>;
    defaultProvider?: AiProviderDto;
}) {
    const agentColumns = getAgentColumns({
        canManage,
        commands,
        agentActivity,
    });

    const agentTable = useDataTable({
        columns: agentColumns,
        data: agents,
        meta,
        url,
    });

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("ai.tabs.agents")}</CardTitle>
                <CardDescription>
                    {t("ai.agentsCard.description")}
                    {defaultProvider
                        ? t("ai.agentsCard.nowDefault", {
                              name: defaultProvider.name,
                          })
                        : t("ai.agentsCard.noDefaultYet")}
                </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                <DataTablePage
                    table={agentTable}
                    meta={meta}
                    isLoading={isLoading}
                    isError={isError}
                    title=""
                    icon={IconRobot}
                    embedded
                    searchPlaceholder={t("ai.agentsCard.searchPlaceholder")}
                    globalFilter={url.globalFilter}
                    onGlobalFilterChange={url.onGlobalFilterChange}
                    actions={[
                        {
                            id: "refresh",
                            label: t("ai.reload"),
                            icon: IconRefresh,
                            onClick: () => void refetch(),
                            disabled: isFetching,
                        },
                    ]}
                    onRetry={() => void refetch()}
                    colSpan={agentColumns.length}
                    emptyMessage={t("ai.agentsCard.empty")}
                    views={TABLE_AND_CARD_VIEWS}
                    view={view}
                    onViewChange={onViewChange}
                    renderView={(mode) =>
                        mode === "card" ? (
                            <AgentCardGrid
                                agents={agents}
                                agentActivity={agentActivity}
                                actions={(agent) =>
                                    agentRowActions(agent, commands)
                                }
                            />
                        ) : null
                    }
                />
            </CardContent>
        </Card>
    );
}
