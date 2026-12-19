import IconActivity from "@tabler/icons-react/icons/IconActivity";
import IconBrain from "@tabler/icons-react/icons/IconBrain";
import IconCpu from "@tabler/icons-react/icons/IconCpu";
import IconRobot from "@tabler/icons-react/icons/IconRobot";

import { RecordCard, RecordCardGrid } from "@/components/data-table/record-card";
import type { RowAction } from "@/components/shared/row-actions";
import { t } from "@/lib/i18n";
import type { AgentActivity } from "@/lib/realtime/run-activity";
import type { AiAgentDto } from "../types";

/**
 * The agents tab's card body: one card per registered agent, showing what it
 * is bound to and whether it is busy right now. The same menu the table's
 * actions column serves, per the one-declaration rule.
 */
export function AgentCardGrid({
    agents,
    agentActivity,
    actions,
}: {
    agents: AiAgentDto[];
    agentActivity: Record<string, AgentActivity>;
    actions: (agent: AiAgentDto) => RowAction[];
}) {
    return (
        <RecordCardGrid>
            {agents.map((agent) => (
                <RecordCard
                    key={agent.key}
                    title={agent.label ?? agent.key}
                    subtitle={agent.agent_class}
                    icon={IconRobot}
                    badges={[
                        {
                            label: agent.is_bound
                                ? t("ai.bound")
                                : t("ai.inheriting"),
                            tone: agent.is_bound ? "info" : "outline",
                        },
                    ]}
                    items={[
                        ...(agent.provider
                            ? [
                                  {
                                      icon: IconBrain,
                                      label: agent.provider,
                                  },
                              ]
                            : []),
                        ...(agent.model
                            ? [
                                  {
                                      icon: IconCpu,
                                      label: agent.model,
                                  },
                              ]
                            : []),
                        ...(agentActivity[agent.key] !== undefined
                            ? [
                                  {
                                      icon: IconActivity,
                                      label: t("ai.running"),
                                  },
                              ]
                            : []),
                    ]}
                    actions={actions(agent)}
                />
            ))}
        </RecordCardGrid>
    );
}
