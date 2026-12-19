import { useMemo, useState } from "react";
import { useTable, stockFeatures } from "@tanstack/react-table";
import IconCpu from "@tabler/icons-react/icons/IconCpu";
import IconRefresh from "@tabler/icons-react/icons/IconRefresh";

import { DataTablePage } from "@/components/data-table/data-table-page";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { t } from "@/lib/i18n";
import { PAGINATION } from "@/lib/constants";
import { useAiModels } from "../hooks";
import { getModelColumns } from "../columns";
import type { AiModelDto, AiProviderDto } from "../types";

/** Stable empty list: `data?.data ?? []` would build a new array each render. */
const NO_MODELS: AiModelDto[] = [];

/**
 * The models tab: every registered model, whichever gateway it belongs to.
 *
 * It is the one list that answers "where is model X", so it reads across
 * providers instead of nesting them. One page of models is small (the
 * registry caps a provider at a few dozen), so search and paging run here
 * rather than through the URL — the providers and agents tables already own
 * the shared query parameters, and a third writer would make paging one
 * table page the others. That is also why this table is the client-side
 * one: the query fetches a single large page and the shell pages it here.
 *
 * The body is the shared table shell (search box, refresh, states, footer)
 * — the provider filter chips stay tab-local, because "filter by one
 * gateway" is a question only this list asks.
 */
export function ModelsTab({
    providers,
    canManage,
    onManage,
}: {
    providers: AiProviderDto[];
    canManage: boolean;
    onManage: (provider: AiProviderDto) => void;
}) {
    // Mounted only while its tab is active, so the query runs exactly when
    // somebody is looking at it — the same contract the section's
    // `enabled` flag used to provide from the outside.
    const {
        data: modelsData,
        isLoading,
        isError,
        isFetching,
        refetch,
    } = useAiModels();

    const models = modelsData?.data ?? NO_MODELS;

    const [query, setQuery] = useState("");
    const [providerFilter, setProviderFilter] = useState<string>("all");

    const filtered = useMemo(() => {
        const needle = query.trim().toLowerCase();

        return models.filter((model) => {
            if (
                providerFilter !== "all" &&
                (model.provider_name ?? "") !== providerFilter
            ) {
                return false;
            }

            if (needle === "") {
                return true;
            }

            return [model.model_name, model.label ?? "", model.provider_name ?? ""]
                .join(" ")
                .toLowerCase()
                .includes(needle);
        });
    }, [models, query, providerFilter]);

    const providerNames = useMemo(
        () =>
            Array.from(
                new Set(
                    models
                        .map((model) => model.provider_name)
                        .filter((name): name is string => Boolean(name)),
                ),
            ),
        [models],
    );

    const modelColumns = getModelColumns({
        providers,
        canManage,
        onManage,
    });

    const table = useTable({
        features: stockFeatures,
        enableColumnPinning: true,
        data: filtered,
        columns: modelColumns,
        initialState: {
            pagination: {
                pageIndex: 0,
                pageSize: PAGINATION.DEFAULT_PAGE_SIZE,
            },
        },
    });

    return (
        <Card>
            <CardHeader>
                <div className="grid gap-1">
                    <CardTitle>{t("ai.tiles.registeredModels")}</CardTitle>
                    <CardDescription>
                        {t("ai.modelsCard.description")}
                    </CardDescription>
                </div>
            </CardHeader>
            <CardContent className="p-0">
                {providerNames.length > 1 && (
                    <div className="flex flex-wrap gap-1 px-4 pt-3">
                        <Button
                            type="button"
                            size="sm"
                            variant={
                                providerFilter === "all"
                                    ? "secondary"
                                    : "ghost"
                            }
                            onClick={() => setProviderFilter("all")}
                        >
                            {t("ai.all")}
                        </Button>
                        {providerNames.map((name) => (
                            <Button
                                key={name}
                                type="button"
                                size="sm"
                                variant={
                                    providerFilter === name
                                        ? "secondary"
                                        : "ghost"
                                }
                                onClick={() => setProviderFilter(name)}
                            >
                                <span dir="ltr">{name}</span>
                            </Button>
                        ))}
                    </div>
                )}
                <DataTablePage
                    table={table}
                    isLoading={isLoading}
                    isError={isError}
                    title=""
                    icon={IconCpu}
                    embedded
                    searchPlaceholder={t("ai.modelsCard.searchPlaceholder")}
                    globalFilter={query}
                    onGlobalFilterChange={setQuery}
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
                    colSpan={modelColumns.length}
                    emptyMessage={
                        models.length === 0
                            ? t("ai.modelsCard.emptyNoModels")
                            : t("ai.modelsCard.emptyNoMatch")
                    }
                />
            </CardContent>
        </Card>
    );
}
