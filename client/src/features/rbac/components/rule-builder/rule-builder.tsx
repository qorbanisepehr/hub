import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { IconPlus, IconSearch, IconTrash } from "@tabler/icons-react";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { RepeaterEmptyState } from "@/components/shared";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { t } from "@/lib/i18n";
import { usePermissions } from "@/features/rbac/hooks/use-permissions";
import { fetchRuleBuilderMeta } from "@/features/rbac/api";
import { ruleBuilderKeys } from "@/lib/query-keys";
import type {
    AccessRuleInput,
    Permission,
    PermissionGroup,
} from "@/features/rbac/types";
import { EFFECT_LABELS } from "./types";
import { RuleEditorDialog } from "./rule-editor-dialog";

function flattenPermissions(groups: PermissionGroup[] | undefined): Permission[] {
    return groups?.flatMap((group) => group.permissions ?? []) ?? [];
}

const STATUS_FILTERS = {
    all: t("rbac.shared.all"),
    conditional: t("rbac.rules.statusConditional"),
    unconditional: t("rbac.rules.statusUnconditional"),
} as const;

type StatusFilter = keyof typeof STATUS_FILTERS;

/** A rule counts as conditional when its policy tree has at least one leaf. */
function hasConditions(rule: AccessRuleInput): boolean {
    return (rule.policy?.all?.length ?? 0) > 0;
}

interface RuleBuilderProps {
    value: AccessRuleInput[];
    onChange: (rules: AccessRuleInput[]) => void;
}

export function RuleBuilder({ value, onChange }: RuleBuilderProps) {
    const { data: meta } = useQuery({
        queryKey: ruleBuilderKeys.meta(),
        queryFn: async () => {
            const { data } = await fetchRuleBuilderMeta();
            return data.data;
        },
        staleTime: 5 * 60 * 1000,
    });

    const { data: groups, isLoading } = usePermissions();
    const permissions = useMemo(() => flattenPermissions(groups), [groups]);

    const permissionById = useMemo(
        () => new Map(permissions.map((permission) => [permission.id, permission])),
        [permissions],
    );

    const [editorOpen, setEditorOpen] = useState(false);
    const [editingIndex, setEditingIndex] = useState<number | null>(null);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

    /**
     * Plain allow rules granted through the permission selector also appear
     * here as unconditional rules, so the status filter is how users isolate
     * the rules that actually carry policy conditions.
     */
    const visibleRules = useMemo(() => {
        const normalizedSearch = search.trim().toLowerCase();

        return value
            .map((rule, index) => ({ rule, index }))
            .filter(({ rule }) => {
                if (
                    statusFilter === "conditional" &&
                    !hasConditions(rule)
                ) {
                    return false;
                }
                if (
                    statusFilter === "unconditional" &&
                    hasConditions(rule)
                ) {
                    return false;
                }
                if (!normalizedSearch) {
                    return true;
                }

                const permission = permissionById.get(rule.permission_id);

                return (
                    permission?.display_name
                        .toLowerCase()
                        .includes(normalizedSearch) ||
                    permission?.name.toLowerCase().includes(normalizedSearch)
                );
            });
    }, [value, search, statusFilter, permissionById]);

    const isFiltering =
        search.trim().length > 0 || statusFilter !== "all";

    const openEditor = (index: number | null) => {
        setEditingIndex(index);
        setEditorOpen(true);
    };

    const handleSave = (rule: AccessRuleInput) => {
        if (editingIndex === null) {
            onChange([...value, rule]);
        } else {
            onChange(
                value.map((existing, index) =>
                    index === editingIndex ? rule : existing,
                ),
            );
        }
        setEditorOpen(false);
    };

    const handleDelete = (index: number) => {
        onChange(value.filter((_, existingIndex) => existingIndex !== index));
    };

    const handleToggleActive = (index: number, checked: boolean) => {
        onChange(
            value.map((rule, existingIndex) =>
                existingIndex === index ? { ...rule, is_active: checked } : rule,
            ),
        );
    };

    const draft =
        editingIndex !== null ? value[editingIndex] : undefined;

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-36 flex-1">
                    <IconSearch className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t("rbac.rules.searchPlaceholder")}
                        className="ps-9"
                    />
                </div>
                <Select
                    value={statusFilter}
                    onValueChange={(val) =>
                        setStatusFilter((val ?? "all") as StatusFilter)
                    }
                    itemToStringLabel={(val) => STATUS_FILTERS[val]}
                >
                    <SelectTrigger
                        aria-label={t("rbac.rules.filterLabel")}
                        className="w-32 shrink-0 gap-2"
                    >
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {Object.entries(STATUS_FILTERS).map(
                            ([statusValue, statusLabel]) => (
                                <SelectItem key={statusValue} value={statusValue}>
                                    {statusLabel}
                                </SelectItem>
                            ),
                        )}
                    </SelectContent>
                </Select>
                {isFiltering && value.length > 0 && (
                    <Badge variant="secondary" className="shrink-0 text-xs">
                        {t("rbac.rules.resultCount", {
                                        visible: visibleRules.length,
                                        total: value.length,
                                    })}
                    </Badge>
                )}
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEditor(null)}
                    className="ms-auto shrink-0 gap-1.5"
                >
                    <IconPlus className="size-4" />
                    {t("rbac.rules.add")}
                </Button>
            </div>
            {isLoading ? (
                <div className="space-y-2">
                    <Skeleton className="h-14 w-full rounded-lg" />
                    <Skeleton className="h-14 w-full rounded-lg" />
                </div>
            ) : value.length === 0 ? (
                <RepeaterEmptyState message={t("rbac.rules.emptyHint")} />
            ) : visibleRules.length === 0 ? (
                <RepeaterEmptyState message={t("common.noItemsFound")} />
            ) : (
                <div className="max-h-96 space-y-2 overflow-y-auto overscroll-contain pe-1">
                    {visibleRules.map(({ rule, index }) => {
                        const permission = permissionById.get(
                            rule.permission_id,
                        );
                        const conditionCount =
                            rule.policy?.all?.length ?? 0;

                        return (
                            <div
                                key={`${rule.permission_id}-${index}`}
                                className={cn(
                                    "flex flex-wrap items-center gap-3 rounded-lg border p-3",
                                    !rule.is_active && "opacity-60",
                                )}
                            >
                                <Badge
                                    variant={
                                        rule.effect === "allow"
                                            ? "default"
                                            : "destructive"
                                    }
                                    className="shrink-0"
                                >
                                    {EFFECT_LABELS[rule.effect]}
                                </Badge>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium">
                                        {permission?.display_name ??
                                            t("rbac.rules.permissionFallback", {
                                                id: rule.permission_id,
                                            })}
                                    </p>
                                    <p className="truncate text-xs text-muted-foreground">
                                        {conditionCount > 0
                                            ? t("rbac.rules.conditionsCount", { n: conditionCount })
                                            : t("rbac.rules.unconditional")}
                                        {rule.priority !== null &&
                                        rule.priority !== 0
                                            ? ` • ${t("rbac.rules.prioritySuffix", { n: String(rule.priority) })}`
                                            : ""}
                                    </p>
                                </div>
                                <Switch
                                    size="sm"
                                    checked={rule.is_active ?? true}
                                    onCheckedChange={(checked) =>
                                        handleToggleActive(index, checked)
                                    }
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => openEditor(index)}
                                >
                                    {t("common.edit")}
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={() => handleDelete(index)}
                                >
                                    <IconTrash className="size-4" />
                                </Button>
                            </div>
                        );
                    })}
                </div>
            )}

            <RuleEditorDialog
                open={editorOpen}
                onOpenChange={setEditorOpen}
                onSave={handleSave}
                meta={meta}
                permissions={permissions}
                initialRule={draft}
            />
        </div>
    );
}
