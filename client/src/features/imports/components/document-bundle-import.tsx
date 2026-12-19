import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import IconCircleCheck from "@tabler/icons-react/icons/IconCircleCheck";
import IconFiles from "@tabler/icons-react/icons/IconFiles";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import IconRefresh from "@tabler/icons-react/icons/IconRefresh";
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
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { ErrorBanner } from "@/components/layout/error-banner";
import { BaseDropzone } from "@/components/shared/base-dropzone";
import { DropzoneSurface } from "@/components/shared/dropzone-surface";
import { getApiError } from "@/lib/error-utils";
import { t } from "@/lib/i18n";
import { boardMeetingKeys, importKeys } from "@/lib/query-keys";
import {
    ARCHIVE_DOCUMENT_PATTERN,
    confirmDocumentBundle,
    dryRunDocumentBundle,
    fetchImportEntities,
    type DocumentBundleImported,
    type DocumentBundleOutcome,
    type DocumentBundlePlan,
    type DocumentBundlePlanRow,
    type DocumentBundleRejected,
    type ImportEntity,
} from "../api";

type Phase = "upload" | "preview" | "report";

const FILE_TYPES_ACCEPTED = ".pdf,.jpg,.jpeg,.png,.webp";

const STATUS_LABEL: Record<DocumentBundlePlanRow["status"], string> = {
    ready: t("imports.bundle.statusReady"),
    duplicate: t("imports.bundle.statusDuplicate"),
    pattern: t("imports.bundle.statusPattern"),
    no_meeting: t("imports.bundle.statusNoMeeting"),
};

/**
 * The document-bundle arm of «ورود اطلاعات»: pick many scanned files whose
 * names carry the pattern contract, review how each one maps (file →
 * registry number → meeting date) before anything is written, then confirm.
 * Every file is reported — nothing lands silently.
 */
export function DocumentBundleImport() {
    const queryClient = useQueryClient();

    const [entityName, setEntityName] = useState<string>("");
    const [files, setFiles] = useState<File[]>([]);
    const [pattern, setPattern] = useState<string>(ARCHIVE_DOCUMENT_PATTERN);
    const [phase, setPhase] = useState<Phase>("upload");
    const [plan, setPlan] = useState<DocumentBundlePlan | null>(null);
    const [outcome, setOutcome] = useState<DocumentBundleOutcome | null>(null);
    const [capNotice, setCapNotice] = useState<string | null>(null);

    const entitiesQuery = useQuery({
        queryKey: importKeys.entities(),
        queryFn: async () => (await fetchImportEntities()).data.data,
    });

    const entities: ImportEntity[] =
        (entitiesQuery.data ?? []).filter((e) => (e.kind ?? "tabular") === "document") ?? [];

    const maxFiles =
        entities.find((entity) => entity.entity === entityName)?.max_files ?? 50;

    const dryRun = useMutation({
        mutationFn: async () => {
            if (files.length === 0) throw new Error("no files");
            return (await dryRunDocumentBundle(entityName, files, pattern)).data.data;
        },
        onSuccess: (data) => {
            setPlan(data);
            setOutcome(null);
            setPhase("preview");
        },
    });

    const confirm = useMutation({
        mutationFn: async () => {
            if (files.length === 0) throw new Error("no files");
            return (await confirmDocumentBundle(entityName, files, pattern)).data.data;
        },
        onSuccess: (data) => {
            setOutcome(data);
            setPhase("report");
            // Meetings may have gained مصوب — refresh their document lists.
            void queryClient.invalidateQueries({
            queryKey: boardMeetingKeys.documentsAll(),
        });
        },
    });

    const reset = () => {
        setFiles([]);
        setPlan(null);
        setOutcome(null);
        setCapNotice(null);
        setPhase("upload");
    };

    const busy = dryRun.isPending || confirm.isPending;

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("imports.bundle.title")}</CardTitle>
                <CardDescription>
                    {t("imports.bundle.description")}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {phase === "upload" && (
                    <>
                        <div className="space-y-2">
                            <Label>{t("imports.bundle.entity")}</Label>
                            <RadioGroup
                                value={entityName}
                                onValueChange={(value) => {
                                    setEntityName(value);
                                    setPlan(null);
                                    setCapNotice(null);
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
                                            id={`bundle-entity-${entity.entity}`}
                                        />
                                        <Label
                                            htmlFor={`bundle-entity-${entity.entity}`}
                                            className="font-normal cursor-pointer"
                                        >
                                            {entity.label}
                                        </Label>
                                    </div>
                                ))}
                            </RadioGroup>
                        </div>

                        <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <Label>{t("imports.bundle.patternLabel")}</Label>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={pattern === ARCHIVE_DOCUMENT_PATTERN}
                                    onClick={() => setPattern(ARCHIVE_DOCUMENT_PATTERN)}
                                >
                                    <IconRefresh className="size-4" />
                                    {t("imports.bundle.defaultPattern")}
                                </Button>
                            </div>
                            <Textarea
                                value={pattern}
                                onChange={(event) => setPattern(event.target.value)}
                                dir="ltr"
                                rows={2}
                                className="font-mono text-xs"
                            />
                            <p className="text-xs text-muted-foreground">
                                {t("imports.bundle.patternHelp")}
                            </p>
                        </div>

                        {/*
                            The shared drop target (review F9): drag-and-drop
                            or click on the same surface the meetings use —
                            the raw `<input type="file">` behind a button is
                            gone. The cap notice and the file list keep their
                            old behavior.
                        */}
                        <div className="grid gap-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <Label>{t("imports.bundle.chooseFiles")}</Label>
                                <span className="text-xs text-muted-foreground">
                                    {t("imports.bundle.maxPerRun", {
                                        max: maxFiles,
                                    })}
                                </span>
                            </div>
                            <BaseDropzone
                                multiple
                                accept={FILE_TYPES_ACCEPTED}
                                disabled={!entityName}
                                onFilesSelected={(picked) => {
                                    setFiles(picked.slice(0, maxFiles));
                                    setPlan(null);
                                    setPhase("upload");
                                    setCapNotice(
                                        picked.length > maxFiles
                                            ? t("imports.bundle.capNotice", {
                                                  max: maxFiles,
                                                  ignored: picked.length - maxFiles,
                                              })
                                            : null,
                                    );
                                }}
                            >
                                {files.length > 0 ? (
                                    <div className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2.5">
                                        <div className="flex min-w-0 items-center gap-2">
                                            <IconFiles className="size-4 shrink-0 text-muted-foreground" />
                                            <span className="truncate text-sm">
                                                {t("imports.bundle.filesSelected", {
                                                    n: files.length,
                                                })}
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                setFiles([]);
                                                setPlan(null);
                                                setCapNotice(null);
                                            }}
                                            className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                                            aria-label={t("uploads.removeFile")}
                                        >
                                            <IconX className="size-4" />
                                        </button>
                                    </div>
                                ) : (
                                    <DropzoneSurface
                                        icon={IconFiles}
                                        title={t("imports.bundle.chooseFiles")}
                                        description={t("imports.bundle.acceptHint")}
                                    />
                                )}
                            </BaseDropzone>
                        </div>

                        {capNotice && (
                            <p className="text-xs text-amber-600">{capNotice}</p>
                        )}

                        {files.length > 0 && (
                            <ul className="space-y-1 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
                                {files.map((file) => (
                                    <li key={`${file.name}-${file.size}`} className="truncate">
                                        {file.name}
                                    </li>
                                ))}
                            </ul>
                        )}

                        {dryRun.isError && (
                            <ErrorBanner
                                message={
                                    getApiError(dryRun.error) ??
                                    t("imports.bundle.dryRunError")
                                }
                            />
                        )}

                        <div>
                            <Button
                                disabled={!entityName || files.length === 0 || busy}
                                onClick={() => dryRun.mutate()}
                            >
                                {dryRun.isPending ? (
                                    <IconLoader2 className="size-4 animate-spin" />
                                ) : (
                                    <IconUpload className="size-4" />
                                )}
                                {t("imports.bundle.reviewFiles")}
                            </Button>
                        </div>
                    </>
                )}

                {phase === "preview" && plan && (
                    <BundlePlanPreview
                        plan={plan}
                        busy={busy}
                        onConfirm={() => confirm.mutate()}
                        onBack={reset}
                    />
                )}

                {phase === "report" && outcome && (
                    <BundleOutcomeReport outcome={outcome} onDone={reset} />
                )}
            </CardContent>
        </Card>
    );
}

/**
 * The dry-run preview: how each file maps onto the registry — the «what and
 * how» the user asked for, before anything is written.
 */
function BundlePlanPreview({
    plan,
    busy,
    onConfirm,
    onBack,
}: {
    plan: DocumentBundlePlan;
    busy: boolean;
    onConfirm: () => void;
    onBack: () => void;
}) {
    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
                {plan.importable > 0 && (
                    <Badge variant="secondary">
                        {t("imports.bundle.statusReady")}
                    </Badge>
                )}
                {plan.rejected > 0 && (
                    <Badge variant="destructive">
                        {t("imports.bundle.needsReview")}
                    </Badge>
                )}
                <span className="text-sm text-muted-foreground">
                    {plan.pattern}
                </span>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center">
                <BundleStatBox
                    label={t("imports.bundle.totalFiles")}
                    value={plan.total}
                />
                <BundleStatBox
                    label={t("imports.statImportable")}
                    value={plan.importable}
                    tone="success"
                />
                <BundleStatBox
                    label={t("imports.statRejected")}
                    value={plan.rejected}
                    tone={plan.rejected > 0 ? "danger" : undefined}
                />
            </div>

            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>{t("imports.bundle.fileName")}</TableHead>
                        <TableHead>{t("imports.bundle.registryNumber")}</TableHead>
                        <TableHead>{t("imports.bundle.meeting")}</TableHead>
                        <TableHead>{t("imports.bundle.status")}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {plan.rows.map((row) => (
                        <BundlePlanRowView key={row.file} row={row} />
                    ))}
                </TableBody>
            </Table>

            <div className="flex flex-wrap gap-2">
                <Button
                    disabled={busy || plan.importable === 0}
                    onClick={onConfirm}
                >
                    {busy ? (
                        <IconLoader2 className="size-4 animate-spin" />
                    ) : (
                        <IconCircleCheck className="size-4" />
                    )}
                    {t("imports.bundle.confirmImportFiles", {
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

function BundlePlanRowView({ row }: { row: DocumentBundlePlanRow }) {
    const rejected = row.status !== "ready";
    const duplicate = row.status === "duplicate";

    return (
        <TableRow>
            <TableCell className="max-w-64 truncate font-medium">{row.file}</TableCell>
            <TableCell dir="ltr" className="text-left">
                {row.number ?? "—"}
            </TableCell>
            <TableCell>{row.meeting?.label ?? row.date ?? "—"}</TableCell>
            <TableCell>
                <div className="space-y-1">
                    <Badge
                        variant={
                            rejected
                                ? duplicate
                                    ? "outline"
                                    : "destructive"
                                : "secondary"
                        }
                        className={
                            duplicate ? "text-amber-600" : undefined
                        }
                    >
                        {STATUS_LABEL[row.status]}
                    </Badge>
                    {row.reason && (
                        <p className="text-xs text-muted-foreground">{row.reason}</p>
                    )}
                </div>
            </TableCell>
        </TableRow>
    );
}

/** The post-confirm report: every file accounted for. */
function BundleOutcomeReport({
    outcome,
    onDone,
}: {
    outcome: DocumentBundleOutcome;
    onDone: () => void;
}) {
    const { imported, skipped, failed } = outcome;

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
                <Badge variant={failed.length === 0 ? "secondary" : "destructive"}>
                    {failed.length === 0
                        ? imported.length > 0
                            ? t("imports.bundle.done")
                            : t("imports.bundle.nothingImported")
                        : t("imports.bundle.completedWithErrors")}
                </Badge>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center">
                <BundleStatBox
                    label={t("imports.bundle.imported")}
                    value={imported.length}
                    tone="success"
                />
                <BundleStatBox
                    label={t("imports.statRejected")}
                    value={skipped.length}
                    tone={skipped.length > 0 ? "danger" : undefined}
                />
                <BundleStatBox
                    label={t("imports.bundle.failed")}
                    value={failed.length}
                    tone={failed.length > 0 ? "danger" : undefined}
                />
            </div>

            {imported.length > 0 && (
                <div className="space-y-2">
                    <Label>{t("imports.bundle.imported")}</Label>
                    <ul className="space-y-2">
                        {imported.map((item) => (
                            <BundleImportedRow key={item.source_file} item={item} />
                        ))}
                    </ul>
                </div>
            )}

            {skipped.length > 0 && (
                <div className="space-y-2">
                    <Label>{t("imports.statRejected")}</Label>
                    <ul className="space-y-2">
                        {skipped.map((item) => (
                            <BundleRejectedRow
                                key={item.file + item.reason_code}
                                item={item}
                                tone="warning"
                            />
                        ))}
                    </ul>
                </div>
            )}

            {failed.length > 0 && (
                <div className="space-y-2">
                    <Label>{t("imports.bundle.failed")}</Label>
                    <ul className="space-y-2">
                        {failed.map((item) => (
                            <BundleRejectedRow
                                key={item.file + item.reason_code}
                                item={item}
                                tone="danger"
                            />
                        ))}
                    </ul>
                </div>
            )}

            <Button variant="outline" onClick={onDone}>
                {t("imports.bundle.importAnotherBatch")}
            </Button>
        </div>
    );
}

function BundleImportedRow({ item }: { item: DocumentBundleImported }) {
    const registryNumber =
        typeof item.document.metadata.registry_number === "string"
            ? item.document.metadata.registry_number
            : null;

    return (
        <li className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
            <span className="font-medium">{item.source_file}</span>
            {item.meeting && (
                <span>
                    {" "}
                    {t("imports.bundle.meetingRef", {
                        label: item.meeting.label,
                    })}
                </span>
            )}
            {registryNumber && <span> ({registryNumber})</span>}
        </li>
    );
}

function BundleRejectedRow({
    item,
    tone,
}: {
    item: DocumentBundleRejected;
    tone: "warning" | "danger";
}) {
    return (
        <li
            className={`rounded-lg p-3 text-sm ${
                tone === "warning"
                    ? "bg-amber-50 text-amber-700"
                    : "bg-destructive/10 text-destructive"
            }`}
        >
            <span className="font-medium">{item.file}</span>
            <span className="text-xs"> — {item.reason}</span>
        </li>
    );
}

function BundleStatBox({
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