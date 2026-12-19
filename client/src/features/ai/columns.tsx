import type { ColumnDef, Row, StockFeatures } from "@tanstack/react-table";
import IconActivity from "@tabler/icons-react/icons/IconActivity";
import IconCircleOff from "@tabler/icons-react/icons/IconCircleOff";
import IconCpu from "@tabler/icons-react/icons/IconCpu";
import IconKey from "@tabler/icons-react/icons/IconKey";
import IconPencil from "@tabler/icons-react/icons/IconPencil";
import IconPlugConnected from "@tabler/icons-react/icons/IconPlugConnected";
import IconStar from "@tabler/icons-react/icons/IconStar";

import { RowActions, type RowAction } from "@/components/shared/row-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { PERMISSIONS } from "@/lib/permissions";
import { capabilityLabel, driverLabel, isKeyless } from "./labels";
import { AgentRunBadge } from "./components/agent-run-badge";
import type { AgentActivity } from "@/lib/realtime/run-activity";
import type {
    AiAgentDto,
    AiModelDto,
    AiProviderDto,
} from "./types";

/** What the provider rows can be told to do, wired by the section. */
export interface AiProviderCommands {
    /** The connection probe (the run machine lives in its own hook). */
    isTesting: (provider: AiProviderDto) => boolean;
    onTest: (provider: AiProviderDto) => void;
    onEdit: (provider: AiProviderDto) => void;
    onManageModels: (provider: AiProviderDto) => void;
    onMakeDefault: (name: string) => void;
    makeDefaultPending: boolean;
    onDelete: (name: string) => void;
    deletePending: boolean;
}

/** What the agent rows can be told to do, wired by the section. */
export interface AiAgentCommands {
    onManageBinding: (agent: AiAgentDto) => void;
    onResetBinding: (agent: AiAgentDto) => void;
    resetPending: boolean;
}

/**
 * One declaration per row's commands: the table cell and the card menu
 * are the same menu, so a command cannot exist in one and not the other.
 */
export function providerRowActions(
    provider: AiProviderDto,
    commands: AiProviderCommands,
): RowAction[] {
    const testing = commands.isTesting(provider);

    return [
        {
            icon: <IconActivity className="size-4" />,
            label: t("ai.testConnection"),
            onClick: () => commands.onTest(provider),
            disabled: testing,
            permission: PERMISSIONS.AI_PROVIDER_MANAGE,
        },
        {
            icon: <IconCpu className="size-4" />,
            label: t("ai.manageModels"),
            onClick: () => commands.onManageModels(provider),
            permission: PERMISSIONS.AI_PROVIDER_MANAGE,
        },
        {
            icon: <IconPencil className="size-4" />,
            label: t("common.edit"),
            onClick: () => commands.onEdit(provider),
            permission: PERMISSIONS.AI_PROVIDER_MANAGE,
        },
        ...(provider.is_default
            ? []
            : [
                  {
                      icon: <IconStar className="size-4" />,
                      label: t("ai.makeDefault"),
                      onClick: () => commands.onMakeDefault(provider.name),
                      disabled: commands.makeDefaultPending,
                      permission: PERMISSIONS.AI_PROVIDER_MANAGE,
                  } satisfies RowAction,
              ]),
        {
            type: "confirm-delete",
            label: t("ai.deleteProvider"),
            message: t("ai.deleteProviderMessage", {
                name: provider.name,
            }),
            onConfirm: () => commands.onDelete(provider.name),
            isPending: commands.deletePending || testing,
            permission: PERMISSIONS.AI_PROVIDER_MANAGE,
        },
    ];
}

/**
 * One declaration per agent row's commands, for the same reason as the
 * providers above: the card menu and the table cell are one menu.
 */
export function agentRowActions(
    agent: AiAgentDto,
    commands: AiAgentCommands,
): RowAction[] {
    return [
        {
            icon: <IconPlugConnected className="size-4" />,
            label: t("ai.changeBinding"),
            onClick: () => commands.onManageBinding(agent),
            permission: PERMISSIONS.AI_PROVIDER_MANAGE,
        },
        ...(agent.is_bound
            ? [
                  {
                      icon: <IconCircleOff className="size-4" />,
                      label: t("ai.resetToDefault"),
                      onClick: () => commands.onResetBinding(agent),
                      disabled: commands.resetPending,
                      permission: PERMISSIONS.AI_PROVIDER_MANAGE,
                  } satisfies RowAction,
              ]
            : []),
    ];
}

/**
 * Providers tab columns: name (with the default and inactive marks) /
 * driver / endpoint / credential state / model count (opens the models
 * drawer) / row commands. Everything except `name` and `driver` is
 * derived or unsortable-by-contract, so it is pinned to
 * `enableSorting: false` — the backend whitelist is `name` | `driver`.
 */
export function getProviderColumns({
    canManage,
    commands,
}: {
    canManage: boolean;
    commands: AiProviderCommands;
}): ColumnDef<StockFeatures, AiProviderDto>[] {
    return [
        {
            accessorKey: "name",
            header: t("ai.fields.name"),
            cell: ({ row }: { row: Row<StockFeatures, AiProviderDto> }) => (
                <div className="flex flex-wrap items-center gap-1.5">
                    <span dir="ltr" className="font-medium">
                        {row.original.name}
                    </span>
                    {row.original.is_default && (
                        <Badge variant="info">
                            <IconStar className="size-3" />
                            {t("ai.default")}
                        </Badge>
                    )}
                    {!row.original.is_active && (
                        <Badge variant="outline">{t("common.inactive")}</Badge>
                    )}
                </div>
            ),
        },
        {
            accessorKey: "driver",
            header: t("ai.fields.driver"),
            cell: ({ row }: { row: Row<StockFeatures, AiProviderDto> }) => (
                <span dir="ltr" className="text-muted-foreground text-sm">
                    {driverLabel(row.original.driver)}
                </span>
            ),
        },
        {
            id: "endpoint",
            header: t("ai.fields.endpoint"),
            enableSorting: false,
            cell: ({ row }: { row: Row<StockFeatures, AiProviderDto> }) => (
                <span
                    dir="ltr"
                    className="text-muted-foreground block max-w-56 truncate text-sm"
                >
                    {row.original.base_url ?? t("ai.default")}
                </span>
            ),
        },
        {
            id: "credential",
            header: t("ai.fields.key"),
            enableSorting: false,
            cell: ({ row }: { row: Row<StockFeatures, AiProviderDto> }) =>
                // Only a missing key on a driver that NEEDS one is worth a
                // word: the zero-credential path (Ollama) is a working setup,
                // and a "بدون کلید" badge there read as a fault.
                row.original.has_api_key ? (
                    <span className="text-muted-foreground inline-flex items-center gap-1 text-sm">
                        <IconKey className="size-3.5" />
                        {t("ai.keyStored")}
                    </span>
                ) : isKeyless(row.original.driver) ? (
                    <span className="text-muted-foreground text-sm">
                        {t("ai.keyNotNeeded")}
                    </span>
                ) : (
                    <Badge variant="warning">{t("ai.noKey")}</Badge>
                ),
        },
        {
            id: "models",
            header: t("ai.fields.models"),
            enableSorting: false,
            cell: ({ row }: { row: Row<StockFeatures, AiProviderDto> }) => (
                <button
                    type="button"
                    className="text-muted-foreground text-sm underline-offset-4 hover:underline"
                    onClick={() => commands.onManageModels(row.original)}
                >
                    {row.original.models.length.toLocaleString("fa-IR")}
                </button>
            ),
        },
        ...(canManage
            ? [
                  {
                      id: "actions",
                      header: "",
                      enableSorting: false,
                      cell: ({
                          row,
                      }: {
                          row: Row<StockFeatures, AiProviderDto>;
                      }) => (
                          <RowActions
                              actions={providerRowActions(
                                  row.original,
                                  commands,
                              )}
                          />
                      ),
                  } satisfies ColumnDef<StockFeatures, AiProviderDto>,
              ]
            : []),
    ];
}

/**
 * Agents tab columns: key (with label and the unbound mark) / bound
 * provider / bound model / what is running *right now* / row commands.
 * Nothing here is a sortable backend column, so every derived column is
 * pinned to `enableSorting: false`.
 */
export function getAgentColumns({
    canManage,
    commands,
    agentActivity,
}: {
    canManage: boolean;
    commands: AiAgentCommands;
    agentActivity: Record<string, AgentActivity>;
}): ColumnDef<StockFeatures, AiAgentDto>[] {
    return [
        {
            accessorKey: "key",
            header: t("ai.fields.key"),
            cell: ({ row }: { row: Row<StockFeatures, AiAgentDto> }) => (
                <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span dir="ltr" className="font-medium">
                            {row.original.key}
                        </span>
                        {!row.original.is_bound && (
                            <Badge variant="outline">{t("ai.unbound")}</Badge>
                        )}
                    </div>
                    {row.original.label && (
                        <span className="text-muted-foreground text-sm">
                            {row.original.label}
                        </span>
                    )}
                </div>
            ),
        },
        {
            id: "provider",
            header: t("ai.fields.provider"),
            enableSorting: false,
            cell: ({ row }: { row: Row<StockFeatures, AiAgentDto> }) => (
                <span dir="ltr" className="text-muted-foreground text-sm">
                    {row.original.provider ?? t("ai.default")}
                </span>
            ),
        },
        {
            id: "model",
            header: t("ai.fields.model"),
            enableSorting: false,
            cell: ({ row }: { row: Row<StockFeatures, AiAgentDto> }) => (
                <span dir="ltr" className="text-muted-foreground text-sm">
                    {row.original.model ?? t("ai.default")}
                </span>
            ),
        },
        {
            id: "activity",
            header: t("ai.fields.now"),
            enableSorting: false,
            // The one column that comes from the live channel rather than the
            // registry: it says which agent is being asked *right now*, so an
            // administrator opening Settings with no run of their own still
            // sees the nightly summary they started in another tab.
            cell: ({ row }: { row: Row<StockFeatures, AiAgentDto> }) => {
                const activity = agentActivity[row.original.key];

                return activity === undefined ? (
                    <span className="text-muted-foreground text-xs">—</span>
                ) : (
                    <AgentRunBadge activity={activity} />
                );
            },
        },
        ...(canManage
            ? [
                  {
                      id: "actions",
                      header: "",
                      enableSorting: false,
                      cell: ({
                          row,
                      }: {
                          row: Row<StockFeatures, AiAgentDto>;
                      }) => (
                          <RowActions
                              actions={agentRowActions(
                                  row.original,
                                  commands,
                              )}
                          />
                      ),
                  } satisfies ColumnDef<StockFeatures, AiAgentDto>,
              ]
            : []),
    ];
}

/**
 * Models tab columns: model (name, inactive mark, label) / the gateway it
 * belongs to / capabilities / the command that opens that gateway's model
 * drawer. No column is sortable — the flat list is a client-side window,
 * and its order is the registry's.
 */
export function getModelColumns({
    providers,
    canManage,
    onManage,
}: {
    providers: AiProviderDto[];
    canManage: boolean;
    onManage: (provider: AiProviderDto) => void;
}): ColumnDef<StockFeatures, AiModelDto>[] {
    return [
        {
            id: "model",
            header: t("ai.fields.model"),
            enableSorting: false,
            cell: ({ row }: { row: Row<StockFeatures, AiModelDto> }) => (
                <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span dir="ltr" className="font-medium">
                            {row.original.model_name}
                        </span>
                        {!row.original.is_active && (
                            <Badge variant="outline">
                                {t("common.inactive")}
                            </Badge>
                        )}
                    </div>
                    {row.original.label &&
                        row.original.label !== row.original.model_name && (
                            <span className="text-muted-foreground block text-sm">
                                {row.original.label}
                            </span>
                        )}
                </div>
            ),
        },
        {
            id: "provider",
            header: t("ai.fields.provider"),
            enableSorting: false,
            cell: ({ row }: { row: Row<StockFeatures, AiModelDto> }) => (
                <span
                    dir="ltr"
                    className="text-muted-foreground text-sm"
                >
                    {row.original.provider_name ?? "—"}
                </span>
            ),
        },
        {
            id: "capabilities",
            header: t("ai.fields.capabilities"),
            enableSorting: false,
            cell: ({ row }: { row: Row<StockFeatures, AiModelDto> }) =>
                row.original.capabilities.length === 0 ? (
                    <span className="text-muted-foreground text-sm">—</span>
                ) : (
                    <div className="flex flex-wrap gap-1">
                        {row.original.capabilities.map((capability) => (
                            <Badge
                                key={capability}
                                variant="secondary"
                            >
                                {capabilityLabel(capability)}
                            </Badge>
                        ))}
                    </div>
                ),
        },
        ...(canManage
            ? [
                  {
                      id: "manage",
                      header: "",
                      enableSorting: false,
                      cell: ({
                          row,
                      }: {
                          row: Row<StockFeatures, AiModelDto>;
                      }) => {
                          const owner = providers.find(
                              (provider) =>
                                  provider.name === row.original.provider_name,
                          );

                          return (
                              <div className="text-end">
                                  {owner && (
                                      <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => onManage(owner)}
                                      >
                                          <IconPencil className="size-4" />
                                          {t("common.edit")}
                                      </Button>
                                  )}
                              </div>
                          );
                      },
                  } satisfies ColumnDef<StockFeatures, AiModelDto>,
              ]
            : []),
    ];
}
