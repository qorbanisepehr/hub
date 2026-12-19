import { useMemo, useState } from "react";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ExportDialog, ExportRejected, type ExportFieldOption } from "@/components/shared/export-dialog";
import { t } from "@/lib/i18n";
import {
    EXPORT_MIME_TYPES,
    exportDateStamp,
    saveBlobResponse,
} from "@/lib/download";
import { exportRoleChart } from "@/features/rbac/api";
import { useChartExportFields, useRoleChart } from "@/features/rbac/hooks/use-roles";

type ExportChartDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

/**
 * The role chart's export, assembled from the shared ExportDialog.
 *
 * The chart has one question the shell does not: WHICH chart — the whole one,
 * or the subtree under a chosen root. It rides the shell's extension slot,
 * with this component owning the state, because the shell must stay ignorant
 * of what a "scope" is while the export request must not.
 *
 * An open starts from the whole chart every time: the shell resets its own
 * choices on open, and this one resets scope with it, so a reopening dialog
 * never inherits the last subtree.
 */
export function ExportChartDialog({
    open,
    onOpenChange,
}: ExportChartDialogProps) {
    const { data: roles } = useRoleChart();
    const [scope, setScope] = useState<"all" | "subtree">("all");
    const [rootId, setRootId] = useState<number | null>(null);

    const { data: fields, isLoading: fieldsLoading } = useChartExportFields(
        open,
    );
    const fieldList: ExportFieldOption[] = (fields ?? []).map((field) => ({
        key: field.key,
        label: field.label,
    }));

    const rootOptions = useMemo(
        () =>
            (roles ?? []).toSorted(
                (a, b) => a.display_name.localeCompare(b.display_name, "fa"),
            ),
        [roles],
    );

    const handleOpenChange = (next: boolean) => {
        // Abandoning the dialog means the next open must not silently inherit
        // the last scope: "the whole chart" is the question's default answer.
        if (!next) {
            setScope("all");
            setRootId(null);
        }

        onOpenChange(next);
    };

    const handleExport = async ({
        fields: selected,
        format,
    }: {
        fields: string[];
        format: "csv" | "xlsx";
    }) => {
        if (scope === "subtree" && rootId === null) {
            // Said as a rejection rather than a disabled button, because the
            // requirement lives in the subtree choice itself: the button would
            // have to explain why it is off, and the toast already does.
            throw new ExportRejected(t("rbac.chart.rootRoleRequired"));
        }

        const response = await exportRoleChart({
            scope,
            root_id: scope === "subtree" ? (rootId ?? undefined) : undefined,
            fields: selected,
            format,
        });

        saveBlobResponse(
            response,
            `org-chart-roles-${exportDateStamp()}.${format}`,
            EXPORT_MIME_TYPES[format],
        );
    };

    return (
        <ExportDialog
            open={open}
            onOpenChange={handleOpenChange}
            title={t("rbac.chart.exportTitle")}
            description={t("rbac.chart.exportDescription")}
            formats={[
                { value: "csv", label: t("rbac.chart.formatCsv") },
                { value: "xlsx", label: t("export.formatXlsx") },
            ]}
            formatNote={t("rbac.chart.formatNote")}
            fields={fieldList}
            fieldsLoading={fieldsLoading}
            fieldsLabel={t("rbac.chart.fieldsLabel")}
            fieldsNote={t("rbac.chart.fieldsNote")}
            onExport={handleExport}
            extensions={
                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label>{t("rbac.chart.scopeLabel")}</Label>
                        <RadioGroup
                            value={scope}
                            onValueChange={(value) => {
                                setScope(value as "all" | "subtree");
                                if (value === "all") setRootId(null);
                            }}
                        >
                            <div className="flex items-center gap-2">
                                <RadioGroupItem value="all" id="scope-all" />
                                <Label
                                    htmlFor="scope-all"
                                    className="font-normal cursor-pointer"
                                >
                                    {t("rbac.chart.scopeAll")}
                                </Label>
                            </div>
                            <div className="flex items-center gap-2">
                                <RadioGroupItem
                                    value="subtree"
                                    id="scope-subtree"
                                />
                                <Label
                                    htmlFor="scope-subtree"
                                    className="font-normal cursor-pointer"
                                >
                                    {t("rbac.chart.scopeSubtree")}
                                </Label>
                            </div>
                        </RadioGroup>
                    </div>

                    {scope === "subtree" && (
                        <div className="space-y-2">
                            <Label htmlFor="root-role">
                                {t("rbac.chart.rootRole")}
                            </Label>
                            <Select
                                value={
                                    rootId === null ? null : String(rootId)
                                }
                                onValueChange={(value) =>
                                    setRootId(
                                        value === null ? null : Number(value),
                                    )
                                }
                                itemToStringLabel={(value) =>
                                    value
                                        ? (rootOptions.find(
                                              (r) => String(r.id) === value,
                                          )?.display_name ?? "")
                                        : ""
                                }
                            >
                                <SelectTrigger id="root-role">
                                    <SelectValue
                                        placeholder={t(
                                            "rbac.chart.rootRolePlaceholder",
                                        )}
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    {rootOptions.map((role) => (
                                        <SelectItem
                                            key={role.id}
                                            value={String(role.id)}
                                        >
                                            {role.display_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">
                                {t("rbac.chart.subtreeNote")}
                            </p>
                        </div>
                    )}
                </div>
            }
        />
    );
}
