import IconBrain from "@tabler/icons-react/icons/IconBrain";
import IconPlus from "@tabler/icons-react/icons/IconPlus";
import IconRefresh from "@tabler/icons-react/icons/IconRefresh";

import { DataTablePage } from "@/components/data-table/data-table-page";
import { TABLE_AND_CARD_VIEWS } from "@/components/data-table/list-view";
import { Button } from "@/components/ui/button";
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
import {
    getProviderColumns,
    providerRowActions,
    type AiProviderCommands,
} from "../columns";
import { ProviderCardGrid } from "./provider-card-grid";
import type { AiProviderDto, AiProviderListResponse } from "../types";

/**
 * The «پروایدرها» tab: the gateway registry table and its card view, on the
 * shared table shell. Data, URL state and the row commands are the section's
 * — this tab is the table's wiring, so the section stays a switchboard over
 * three tabs rather than three tables.
 */
export function ProvidersTab({
    providers,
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
    defaultProvider,
    onCreate,
}: {
    providers: AiProviderDto[];
    meta?: AiProviderListResponse["meta"];
    isLoading: boolean;
    isError: boolean;
    isFetching: boolean;
    refetch: () => void;
    url: ReturnType<typeof useDataTableUrlState>;
    view: string;
    onViewChange: (mode: string) => void;
    canManage: boolean;
    commands: AiProviderCommands;
    defaultProvider?: AiProviderDto;
    onCreate: () => void;
}) {
    const providerColumns = getProviderColumns({ canManage, commands });

    const providerTable = useDataTable({
        columns: providerColumns,
        data: providers,
        meta,
        url,
    });

    return (
        <Card>
            <CardHeader className="flex flex-wrap items-start justify-between gap-3">
                <div className="grid gap-1">
                    <CardTitle>
                        {t("ai.providersCard.title")}
                    </CardTitle>
                    <CardDescription>
                        {t("ai.providersCard.description")}
                    </CardDescription>
                </div>
                {canManage && (
                    <Button type="button" onClick={onCreate}>
                        <IconPlus className="size-4" />
                        {t("ai.addProvider")}
                    </Button>
                )}
            </CardHeader>
            <CardContent className="p-0">
                <DataTablePage
                    table={providerTable}
                    meta={meta}
                    isLoading={isLoading}
                    isError={isError}
                    title=""
                    icon={IconBrain}
                    embedded
                    searchPlaceholder={t("ai.providersCard.searchPlaceholder")}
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
                    colSpan={providerColumns.length}
                    emptyMessage={t("ai.providersCard.empty")}
                    emptyAction={
                        canManage ? (
                            <Button type="button" onClick={onCreate}>
                                <IconPlus className="size-4" />
                                {t("ai.addProvider")}
                            </Button>
                        ) : undefined
                    }
                    views={TABLE_AND_CARD_VIEWS}
                    view={view}
                    onViewChange={onViewChange}
                    renderView={(mode) =>
                        mode === "card" ? (
                            <ProviderCardGrid
                                providers={providers}
                                defaultProvider={defaultProvider}
                                actions={(provider) =>
                                    providerRowActions(provider, commands)
                                }
                                isTesting={commands.isTesting}
                                onTest={commands.onTest}
                                onOpenModels={commands.onManageModels}
                            />
                        ) : null
                    }
                />
            </CardContent>
        </Card>
    );
}
