import IconBrain from "@tabler/icons-react/icons/IconBrain";
import IconCpu from "@tabler/icons-react/icons/IconCpu";
import IconRobot from "@tabler/icons-react/icons/IconRobot";
import IconStar from "@tabler/icons-react/icons/IconStar";

import { t } from "@/lib/i18n";
import { StatusTile } from "./status-tile";
import { driverLabel } from "../labels";
import type { AiAgentDto, AiProviderDto } from "../types";

/**
 * The four headline facts above the tabs: which gateway answers by default,
 * how many are alive, how many models the registry holds, and how many
 * agents have a binding of their own.
 *
 * The counts describe the *current page* of each list, not the whole
 * registry — the same numbers the tabs below are paging through, so a tile
 * never claims a total the table under it contradicts.
 */
export function AiSettingsTiles({
    providers,
    agents,
    runningAgents,
    onOpenActivity,
}: {
    providers: AiProviderDto[];
    agents: AiAgentDto[];
    runningAgents: number;
    onOpenActivity: () => void;
}) {
    const defaultProvider = providers.find((provider) => provider.is_default);
    const activeProviders = providers.filter((provider) => provider.is_active);
    const modelCount = providers.reduce(
        (total, provider) => total + provider.models.length,
        0,
    );
    const boundAgents = agents.filter((agent) => agent.is_bound).length;

    return (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatusTile
                icon={IconStar}
                label={t("ai.tiles.defaultProvider")}
                value={
                    defaultProvider ? (
                        <span dir="ltr">{defaultProvider.name}</span>
                    ) : (
                        t("ai.tiles.notSet")
                    )
                }
                hint={
                    defaultProvider
                        ? driverLabel(defaultProvider.driver)
                        : t("ai.tiles.needsDefaultHint")
                }
                tone={defaultProvider ? "success" : "warning"}
            />
            <StatusTile
                icon={IconBrain}
                label={t("ai.tiles.activeProviders")}
                value={t("ai.tiles.ofTotal", {
                    active: activeProviders.length.toLocaleString("fa-IR"),
                    total: providers.length.toLocaleString("fa-IR"),
                })}
                hint={t("ai.tiles.inactiveProviderHint")}
            />
            <StatusTile
                icon={IconCpu}
                label={t("ai.tiles.registeredModels")}
                value={modelCount.toLocaleString("fa-IR")}
                hint={t("ai.tiles.modelNameHint")}
            />
            <StatusTile
                icon={IconRobot}
                label={t("ai.tiles.boundAgents")}
                value={t("ai.tiles.ofTotal", {
                    active: boundAgents.toLocaleString("fa-IR"),
                    total: agents.length.toLocaleString("fa-IR"),
                })}
                hint={
                    runningAgents > 0
                        ? t("ai.tiles.runningNowHint", {
                              count: runningAgents.toLocaleString("fa-IR"),
                          })
                        : t("ai.tiles.inheritRestHint")
                }
                onClick={
                    runningAgents > 0 ? onOpenActivity : undefined
                }
            />
        </div>
    );
}
