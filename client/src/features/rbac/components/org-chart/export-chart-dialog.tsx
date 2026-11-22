import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { IconDownload, IconLoader2 } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { getApiError } from "@/lib/error-utils";
import { saveBlobResponse, exportDateStamp, EXPORT_MIME_TYPES } from "@/lib/download";
import { t } from "@/lib/i18n";
import {
    exportRoleChart,
    fetchChartExportFields,
    type ChartExportField,
} from "@/features/rbac/api";
import { useRoleChart } from "@/features/rbac/hooks/use-roles";

type ExportChartDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

export function ExportChartDialog({
    open,
    onOpenChange,
}: ExportChartDialogProps) {
    const { data: roles } = useRoleChart();
    const [dialogKey, setDialogKey] = useState(0);
    const [scope, setScope] = useState<"all" | "subtree">("all");
    const [rootId, setRootId] = useState<number | null>(null);
    const [format, setFormat] = useState<"csv" | "xlsx">("csv");
    const [selectedFields, setSelectedFields] = useState<string[]>([]);
    const [isExporting, setIsExporting] = useState(false);

    const { data: fields } = useQuery({
        queryKey: ["chart-export-fields"],
        queryFn: async () => {
            const { data } = await fetchChartExportFields();
            return data.data;
        },
        enabled: open,
    });
    const fieldList: ChartExportField[] = fields ?? [];

    const rootOptions = useMemo(
        () =>
            (roles ?? []).toSorted(
                (a, b) => a.display_name.localeCompare(b.display_name, "fa"),
            ),
        [roles],
    );

    const toggleField = (key: string) => {
        setSelectedFields((prev) =>
            prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
        );
    };

    const handleExport = async () => {
        if (scope === "subtree" && rootId === null) {
            toast.error(t("rbac.chart.rootRoleRequired"));
            return;
        }
        setIsExporting(true);
        try {
            const response = await exportRoleChart({
                scope,
                root_id:
                    scope === "subtree" ? (rootId ?? undefined) : undefined,
                fields: selectedFields,
                format,
            });

            saveBlobResponse(
                response,
                `org-chart-roles-${exportDateStamp()}.${format}`,
                EXPORT_MIME_TYPES[format],
            );

            toast.success(t("export.success"));
            onOpenChange(false);
        } catch (err) {
            toast.error(getApiError(err) ?? t("export.failed"));
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <ResponsiveDialog
            key={dialogKey}
            open={open}
            onOpenChange={(next) => {
                if (next) setDialogKey((k) => k + 1);
                onOpenChange(next);
            }}
            title={t("rbac.chart.exportTitle")}
            description={t("rbac.chart.exportDescription")}
            footer={
                <>
                    <Button variant="ghost" onClick={() => onOpenChange(false)}>
                        {t("common.cancel")}
                    </Button>
                    <Button onClick={handleExport} disabled={isExporting}>
                        {isExporting ? (
                            <IconLoader2 className="size-4 animate-spin" />
                        ) : (
                            <IconDownload className="size-4" />
                        )}
                        {t("export.download")}
                    </Button>
                </>
            }
        >
            <div className="space-y-6">
                <div className="space-y-2">
                    <Label>{t("rbac.chart.formatLabel")}</Label>
                    <RadioGroup
                        value={format}
                        onValueChange={(value) =>
                            setFormat(value as "csv" | "xlsx")
                        }
                        className="flex flex-wrap gap-4"
                    >
                        <div className="flex items-center gap-2">
                            <RadioGroupItem value="csv" id="chart-format-csv" />
                            <Label
                                htmlFor="chart-format-csv"
                                className="font-normal cursor-pointer"
                            >
                                {t("rbac.chart.formatCsv")}
                            </Label>
                        </div>
                        <div className="flex items-center gap-2">
                            <RadioGroupItem
                                value="xlsx"
                                id="chart-format-xlsx"
                            />
                            <Label
                                htmlFor="chart-format-xlsx"
                                className="font-normal cursor-pointer"
                            >
                                {t("export.formatXlsx")}
                            </Label>
                        </div>
                    </RadioGroup>
                    <p className="text-xs text-muted-foreground">
                        {t("rbac.chart.formatNote")}
                    </p>
                </div>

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
                        <Label htmlFor="root-role">{t("rbac.chart.rootRole")}</Label>
                        <Select
                            value={rootId === null ? null : String(rootId)}
                            onValueChange={(value) =>
                                setRootId(value === null ? null : Number(value))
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
                                <SelectValue placeholder={t("rbac.chart.rootRolePlaceholder")} />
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

                <div className="space-y-2">
                    <Label>{t("rbac.chart.fieldsLabel")}</Label>
                    <p className="text-xs text-muted-foreground">
                        {t("rbac.chart.fieldsNote")}
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {fieldList.map((field) => (
                            <div
                                key={field.key}
                                className="flex items-center gap-2"
                            >
                                <Checkbox
                                    id={`field-${field.key}`}
                                    checked={selectedFields.includes(field.key)}
                                    onCheckedChange={() =>
                                        toggleField(field.key)
                                    }
                                />
                                <Label
                                    htmlFor={`field-${field.key}`}
                                    className="font-normal cursor-pointer"
                                >
                                    {field.label}
                                </Label>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </ResponsiveDialog>
    );
}
