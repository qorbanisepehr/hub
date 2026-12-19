import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import IconCircleCheck from "@tabler/icons-react/icons/IconCircleCheck";
import IconDownload from "@tabler/icons-react/icons/IconDownload";
import IconFileSpreadsheet from "@tabler/icons-react/icons/IconFileSpreadsheet";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import IconUpload from "@tabler/icons-react/icons/IconUpload";
import IconX from "@tabler/icons-react/icons/IconX";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
    RadioGroup,
    RadioGroupItem,
} from "@/components/ui/radio-group";
import { ErrorBanner } from "@/components/layout/error-banner";
import { ErrorSection } from "@/components/layout/error-section";
import { EmptyState } from "@/components/layout/empty-state";
import { BaseDropzone } from "@/components/shared/base-dropzone";
import { DropzoneSurface } from "@/components/shared/dropzone-surface";
import { getApiError } from "@/lib/error-utils";
import { saveBlobResponse } from "@/lib/download";
import { t } from "@/lib/i18n";
import { importKeys } from "@/lib/query-keys";
import {
    confirmImport,
    dryRunImport,
    fetchImportEntities,
    fetchImportTemplate,
    type ImportEntity,
    type ImportPlan,
    type ImportRejectedRow,
} from "../api";

type Phase = "upload" | "preview" | "report";

const FORMATS = [
    { value: "xlsx", label: t("imports.formatXlsx") },
    { value: "csv", label: t("imports.formatCsv") },
] as const;

type Format = (typeof FORMATS)[number]["value"];

/** Number of rejected rows shown inline before «and N more». */
const MAX_SHOWN_REJECTIONS = 5;

function formatLabel(format: string): string {
    return FORMATS.find((f) => f.value === format)?.label ?? format;
}

/**
 * The settings «ورود اطلاعات» tab: upload a filled template, inspect the
 * dry-run preview (mapping + per-row statuses), then confirm to persist.
 * Nothing is written until the user confirms — the dry-run endpoint never
 * persists, and the confirm endpoint re-validates server-side.
 */
export function ImportSection() {
    const queryClient = useQueryClient();

    const [entityName, setEntityName] = useState<string>("");
    const [format, setFormat] = useState<Format>("xlsx");
    const [file, setFile] = useState<File | null>(null);
    const [phase, setPhase] = useState<Phase>("upload");
    const [plan, setPlan] = useState<ImportPlan | null>(null);
    const [outcome, setOutcome] = useState<{
        created: number;
        updated: number;
        rejected: ImportRejectedRow[];
    } | null>(null);

    const entitiesQuery = useQuery({
        queryKey: importKeys.entities(),
        queryFn: async () => (await fetchImportEntities()).data.data,
    });

    const entities: ImportEntity[] = (entitiesQuery.data ?? []).filter(
        (entity) => (entity.kind ?? "tabular") === "tabular",
    );

    const dryRun = useMutation({
        mutationFn: async () => {
            if (!file) throw new Error("no file");
            return (await dryRunImport(entityName, file, format)).data.data;
        },
        onSuccess: (data) => {
            setPlan(data);
            setOutcome(null);
            setPhase("preview");
        },
    });

    const confirm = useMutation({
        mutationFn: async () => {
            if (!file) throw new Error("no file");
            return (await confirmImport(entityName, file, format)).data.data;
        },
        onSuccess: (data) => {
            setOutcome({
                created: data.created,
                updated: data.updated,
                rejected: data.rejected,
            });
            setPhase("report");
            // Employees (and any future entity) may have changed.
            void queryClient.invalidateQueries();
        },
    });

    const downloadTemplate = async () => {
        const response = await fetchImportTemplate(entityName, format);
        saveBlobResponse(
            response,
            `${entityName}-template.${format}`,
            format === "csv"
                ? "text/csv;charset=utf-8"
                : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        );
    };

    const reset = () => {
        setFile(null);
        setPlan(null);
        setOutcome(null);
        setPhase("upload");
    };

    const busy = dryRun.isPending || confirm.isPending;

    if (entitiesQuery.isLoading) {
        return (
            <Card>
                <CardContent className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
                    <IconLoader2 className="size-4 animate-spin" />
                    {t("common.loadingEllipsis")}
                </CardContent>
            </Card>
        );
    }

    if (entitiesQuery.isError) {
        return (
            <ErrorSection
                description={t("imports.entitiesLoadError")}
                onRetry={() => void entitiesQuery.refetch()}
            />
        );
    }

    if (entities.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>{t("imports.title")}</CardTitle>
                    <CardDescription>
                        {t("imports.emptyDescription")}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <EmptyState
                        icon={IconFileSpreadsheet}
                        message={t("imports.noEntities")}
                        variant="compact"
                    />
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("imports.title")}</CardTitle>
                <CardDescription>
                    {t("imports.description")}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {phase === "upload" && (
                    <>
                        <div className="space-y-2">
                            <Label>{t("imports.dataType")}</Label>
                            <RadioGroup
                                value={entityName}
                                onValueChange={(value) => {
                                    setEntityName(value);
                                    setFile(null);
                                    setPlan(null);
                                }}
                                className="flex flex-wrap gap-4"
                            >
                                {entities.map((entity) => (
                                    <div
                                        key={entity.entity}
                                        className="flex items-center gap-2"
                                    >
                                        <RadioGroupItem
                                            value={entity.entity}
                                            id={`import-entity-${entity.entity}`}
                                        />
                                        <Label
                                            htmlFor={`import-entity-${entity.entity}`}
                                            className="font-normal cursor-pointer"
                                        >
                                            {entity.label}
                                        </Label>
                                    </div>
                                ))}
                            </RadioGroup>
                        </div>

                        <div className="space-y-2">
                            <Label>{t("imports.fileFormat")}</Label>
                            <RadioGroup
                                value={format}
                                onValueChange={(value) =>
                                    setFormat(value as Format)
                                }
                                className="flex flex-wrap gap-4"
                            >
                                {FORMATS.map((option) => (
                                    <div
                                        key={option.value}
                                        className="flex items-center gap-2"
                                    >
                                        <RadioGroupItem
                                            value={option.value}
                                            id={`import-format-${option.value}`}
                                        />
                                        <Label
                                            htmlFor={`import-format-${option.value}`}
                                            className="font-normal cursor-pointer"
                                        >
                                            {option.label}
                                        </Label>
                                    </div>
                                ))}
                            </RadioGroup>
                        </div>

                        {/*
                            The shared drop target (review F9): drag-and-drop
                            or click on the same surface the meetings use —
                            the raw `<input type="file">` behind a button is
                            gone. Picking a file resets the plan, exactly as
                            the old input did.
                        */}
                        <div className="grid gap-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <Label>{t("imports.chooseFile")}</Label>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={!entityName}
                                    onClick={() => void downloadTemplate()}
                                >
                                    <IconDownload className="size-4" />
                                    {t("imports.downloadTemplate")}
                                </Button>
                            </div>
                            <BaseDropzone
                                accept=".xlsx,.csv"
                                disabled={!entityName}
                                onFilesSelected={(incoming) => {
                                    setFile(incoming[0] ?? null);
                                    setPlan(null);
                                    setPhase("upload");
                                }}
                            >
                                {file ? (
                                    <div className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2.5">
                                        <div className="flex min-w-0 items-center gap-2">
                                            <IconFileSpreadsheet className="size-4 shrink-0 text-muted-foreground" />
                                            <span className="truncate text-sm" dir="ltr">
                                                {file.name}
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                setFile(null);
                                                setPlan(null);
                                            }}
                                            className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                                            aria-label={t("uploads.removeFile")}
                                        >
                                            <IconX className="size-4" />
                                        </button>
                                    </div>
                                ) : (
                                    <DropzoneSurface
                                        icon={IconFileSpreadsheet}
                                        title={t("imports.chooseFile")}
                                        description={t("imports.acceptHint")}
                                    />
                                )}
                            </BaseDropzone>
                        </div>

                        {dryRun.isError && (
                            <ErrorBanner
                                message={
                                    getApiError(dryRun.error) ??
                                    t("imports.dryRunError")
                                }
                            />
                        )}

                        <div>
                            <Button
                                disabled={!file || !entityName || busy}
                                onClick={() => dryRun.mutate()}
                            >
                                {dryRun.isPending ? (
                                    <IconLoader2 className="size-4 animate-spin" />
                                ) : (
                                    <IconUpload className="size-4" />
                                )}
                                {t("imports.reviewFile")}
                            </Button>
                        </div>
                    </>
                )}

                {phase === "preview" && plan && (
                    <PlanPreview
                        plan={plan}
                        busy={busy}
                        onConfirm={() => confirm.mutate()}
                        onBack={reset}
                    />
                )}

                {phase === "report" && outcome && (
                    <OutcomeReport
                        outcome={outcome}
                        onDone={reset}
                    />
                )}
            </CardContent>
        </Card>
    );
}

/** The dry-run preview: mapping summary, counts, and rejection list. */
function PlanPreview({
    plan,
    busy,
    onConfirm,
    onBack,
}: {
    plan: ImportPlan;
    busy: boolean;
    onConfirm: () => void;
    onBack: () => void;
}) {
    const unknown = plan.mapping.unknown;

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
                <Badge variant={plan.valid ? "secondary" : "destructive"}>
                    {plan.valid
                        ? t("imports.ready")
                        : t("imports.needsFix")}
                </Badge>
                <Badge variant="outline">
                    {formatLabel(plan.source.format)}
                </Badge>
                {plan.source.template && (
                    <Badge variant="outline">
                        {t("imports.officialTemplate")}
                    </Badge>
                )}
                <span className="text-sm text-muted-foreground">
                    {plan.source.file}
                </span>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center">
                <StatBox
                    label={t("imports.statRows")}
                    value={plan.total}
                />
                <StatBox
                    label={t("imports.statImportable")}
                    value={plan.importable}
                    tone="success"
                />
                <StatBox
                    label={t("imports.statRejected")}
                    value={plan.rejected.length}
                    tone={plan.rejected.length > 0 ? "danger" : undefined}
                />
            </div>

            {plan.mapping.missing_required.length > 0 && (
                <ErrorBanner
                    message={t("imports.missingColumns", {
                        columns: plan.mapping.missing_required.join("، "),
                    })}
                />
            )}

            {unknown.length > 0 && (
                <div className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                    {t("imports.unknownColumns", {
                        columns: unknown.join("، "),
                    })}
                </div>
            )}

            {plan.rejected.length > 0 && (
                <div className="space-y-2">
                    <Label>{t("imports.rejectedRows")}</Label>
                    <ul className="space-y-2">
                        {plan.rejected
                            .slice(0, MAX_SHOWN_REJECTIONS)
                            .map((rejection) => (
                                <li
                                    key={rejection.row}
                                    className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
                                >
                                    <span className="font-medium">
                                        {t("imports.rowNumber", {
                                            n: rejection.row,
                                        })}
                                    </span>{" "}
                                    {Object.values(rejection.errors)
                                        .flat()
                                        .join(" — ")}
                                </li>
                            ))}
                    </ul>
                    {plan.rejected.length > MAX_SHOWN_REJECTIONS && (
                        <p className="text-xs text-muted-foreground">
                            {t("imports.moreRows", {
                                n: plan.rejected.length - MAX_SHOWN_REJECTIONS,
                            })}
                        </p>
                    )}
                </div>
            )}

            <div className="flex flex-wrap gap-2">
                <Button
                    disabled={busy || !plan.valid || plan.importable === 0}
                    onClick={onConfirm}
                >
                    {busy ? (
                        <IconLoader2 className="size-4 animate-spin" />
                    ) : (
                        <IconCircleCheck className="size-4" />
                    )}
                    {t("imports.confirmImportRows", {
                        n: plan.importable,
                    })}
                </Button>
                <Button variant="ghost" onClick={onBack}>
                    {t("common.back")}
                </Button>
            </div>
        </div>
    );
}

/** The post-confirm report: what landed and what was refused. */
function OutcomeReport({
    outcome,
    onDone,
}: {
    outcome: { created: number; updated: number; rejected: ImportRejectedRow[] };
    onDone: () => void;
}) {
    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
                <Badge
                    variant={
                        outcome.rejected.length === 0
                            ? "secondary"
                            : "destructive"
                    }
                >
                    {outcome.rejected.length === 0
                        ? t("imports.completed")
                        : t("imports.completedWithRejections")}
                </Badge>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center">
                <StatBox
                    label={t("imports.created")}
                    value={outcome.created}
                    tone="success"
                />
                <StatBox
                    label={t("imports.updated")}
                    value={outcome.updated}
                />
                <StatBox
                    label={t("imports.statRejected")}
                    value={outcome.rejected.length}
                    tone={outcome.rejected.length > 0 ? "danger" : undefined}
                />
            </div>

            {outcome.rejected.length > 0 && (
                <div className="space-y-2">
                    <Label>{t("imports.rejectedRows")}</Label>
                    <ul className="space-y-2">
                        {outcome.rejected
                            .slice(0, MAX_SHOWN_REJECTIONS)
                            .map((rejection) => (
                                <li
                                    key={rejection.row}
                                    className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
                                >
                                    <span className="font-medium">
                                        {t("imports.rowNumber", {
                                            n: rejection.row,
                                        })}
                                    </span>{" "}
                                    {Object.values(rejection.errors)
                                        .flat()
                                        .join(" — ")}
                                </li>
                            ))}
                    </ul>
                    {outcome.rejected.length > MAX_SHOWN_REJECTIONS && (
                        <p className="text-xs text-muted-foreground">
                            {t("imports.moreRows", {
                                n:
                                    outcome.rejected.length -
                                    MAX_SHOWN_REJECTIONS,
                            })}
                        </p>
                    )}
                </div>
            )}

            <Button variant="outline" onClick={onDone}>
                {t("imports.importAnotherFile")}
            </Button>
        </div>
    );
}

function StatBox({
    label,
    value,
    tone,
}: {
    label: string;
    value: number;
    tone?: "success" | "danger";
}) {
    return (
        <div className="rounded-lg border p-3">
            <div
                className={`text-2xl font-bold ${
                    tone === "success"
                        ? "text-emerald-600"
                        : tone === "danger"
                          ? "text-destructive"
                          : ""
                }`}
            >
                {value}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">{label}</div>
        </div>
    );
}
