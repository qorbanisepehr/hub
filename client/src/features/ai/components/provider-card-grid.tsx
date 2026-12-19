import IconActivity from "@tabler/icons-react/icons/IconActivity";
import IconBrain from "@tabler/icons-react/icons/IconBrain";
import IconCpu from "@tabler/icons-react/icons/IconCpu";
import IconKey from "@tabler/icons-react/icons/IconKey";
import IconSparkles from "@tabler/icons-react/icons/IconSparkles";

import { Button } from "@/components/ui/button";
import { RecordCard, RecordCardGrid } from "@/components/data-table/record-card";
import type { RowAction } from "@/components/shared/row-actions";
import { t } from "@/lib/i18n";
import { driverLabel, isKeyless } from "../labels";
import type { AiProviderDto } from "../types";

/** The providers tab's card body; the default leads. */
export function ProviderCardGrid({
    providers,
    defaultProvider,
    actions,
    isTesting,
    onTest,
    onOpenModels,
}: {
    providers: AiProviderDto[];
    defaultProvider?: AiProviderDto;
    actions: (provider: AiProviderDto) => RowAction[];
    isTesting: (provider: AiProviderDto) => boolean;
    onTest: (provider: AiProviderDto) => void;
    onOpenModels: (provider: AiProviderDto) => void;
}) {
    // The default first, then the rest in the order the server sent them.
    const ordered = defaultProvider
        ? [
              defaultProvider,
              ...providers.filter((p) => p.name !== defaultProvider.name),
          ]
        : providers;

    return (
        <RecordCardGrid>
            {ordered.map((provider) => {
                const testing = isTesting(provider);

                return (
                    <RecordCard
                        key={provider.name}
                        title={
                            <span dir="ltr" className="font-medium">
                                {provider.name}
                            </span>
                        }
                        subtitle={provider.base_url ?? undefined}
                        icon={IconBrain}
                        badges={[
                            {
                                label: driverLabel(provider.driver),
                                tone: "outline",
                            },
                            ...(provider.is_default
                                ? [
                                      {
                                          label: t("ai.default"),
                                          tone: "info" as const,
                                      },
                                  ]
                                : []),
                            ...(provider.is_active
                                ? []
                                : [
                                      {
                                          label: t("common.inactive"),
                                          tone: "secondary" as const,
                                      },
                                  ]),
                            ...(!provider.has_api_key &&
                            !isKeyless(provider.driver)
                                ? [
                                      {
                                          label: t("ai.noKey"),
                                          tone: "warning" as const,
                                      },
                                  ]
                                : []),
                        ]}
                        items={[
                            {
                                icon: IconCpu,
                                label: t("ai.modelsCount", {
                                    count:
                                        provider.models.length.toLocaleString(
                                            "fa-IR",
                                        ),
                                }),
                            },
                            ...(provider.has_api_key
                                ? [
                                      {
                                          icon: IconKey,
                                          label: t("ai.keyStoredCard"),
                                      },
                                  ]
                                : []),
                        ]}
                        actions={actions(provider)}
                    >
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={testing}
                            onClick={() => onTest(provider)}
                        >
                            <IconActivity className="size-3.5" />
                            {testing ? t("ai.testing") : t("ai.testConnection")}
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => onOpenModels(provider)}
                        >
                            <IconSparkles className="size-3.5" />
                            {t("ai.tabs.models")}
                        </Button>
                    </RecordCard>
                );
            })}
        </RecordCardGrid>
    );
}
