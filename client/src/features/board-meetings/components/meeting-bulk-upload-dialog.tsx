import { useRef, useState } from "react";
import IconCircleCheck from "@tabler/icons-react/icons/IconCircleCheck";
import IconCircleMinus from "@tabler/icons-react/icons/IconCircleMinus";
import IconCircleX from "@tabler/icons-react/icons/IconCircleX";
import IconFileUpload from "@tabler/icons-react/icons/IconFileUpload";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import IconRefresh from "@tabler/icons-react/icons/IconRefresh";
import IconX from "@tabler/icons-react/icons/IconX";

import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BaseDropzone } from "@/components/shared/base-dropzone";
import { DropzoneSurface } from "@/components/shared/dropzone-surface";
import { t } from "@/lib/i18n";
import { useBulkUploadMeetingDocuments } from "../hooks";
import { getApiError } from "@/lib/error-utils";
import { formatBytes } from "@/lib/file-utils";
import type { BulkDocumentUploadReport } from "../types";

/** Mirror of config `documents.board-meeting.max_files` — the server enforces it regardless. */
const BULK_MAX_FILES = 50;

interface BulkRow {
    key: number;
    file: File;
    registryNumber: string;
    title: string;
}

/**
 * Prefill the registry number from a file only when the name matches the
 * known archive shape (`1001(1401-01-17).pdf`, `1001-1(1401-01-17).pdf`). A
 * bare leading year like `1404-budget.pdf` must not be guessed as a number.
 */
function deriveRegistryNumber(fileName: string): string | null {
    const match = fileName.match(
        /^(\d{4})(?:-\d)?\([0-9]{4}-[0-9]{2}-[0-9]{2}\)\.\w+$/,
    );

    return match ? match[1] : null;
}

/**
 * Bulk import dialog: one server call, many files, each paired with its own
 * registry number. The server reports per-file outcomes (imported / duplicate
 * / failed), and the dialog shows that report instead of a single success —
 * a batch that mostly landed is a normal result with its exceptions named.
 */
export function MeetingBulkUploadDialog({
    meetingId,
    open,
    onOpenChange,
}: {
    meetingId: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const nextKey = useRef(0);
    const [rows, setRows] = useState<BulkRow[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [report, setReport] = useState<BulkDocumentUploadReport | null>(null);

    const upload = useBulkUploadMeetingDocuments(meetingId);

    function reset() {
        setRows([]);
        setReport(null);
        setError(null);
    }

    function addFiles(incoming: File[]) {
        if (incoming.length === 0) {
            return;
        }

        if (rows.length + incoming.length > BULK_MAX_FILES) {
            setError(
                t("boardMeetings.documents.bulkMaxFiles", {
                    n: BULK_MAX_FILES.toLocaleString("fa-IR"),
                }),
            );

            return;
        }

        setRows((previous) => [
            ...previous,
            ...incoming.map((file) => ({
                key: nextKey.current++,
                file,
                registryNumber: deriveRegistryNumber(file.name) ?? "",
                title: "",
            })),
        ]);
        setError(null);
    }

    function removeRow(key: number) {
        setRows((previous) => previous.filter((row) => row.key !== key));
    }

    function updateRow(
        key: number,
        patch: Partial<Pick<BulkRow, "registryNumber" | "title">>,
    ) {
        setRows((previous) =>
            previous.map((row) =>
                row.key === key ? { ...row, ...patch } : row,
            ),
        );
    }

    function handleSubmit() {
        if (rows.some((row) => row.registryNumber.trim() === "")) {
            setError(t("boardMeetings.documents.bulkDecisionRequired"));
            return;
        }

        const formData = new FormData();

        rows.forEach((row, index) => {
            formData.append(`entries[${index}][file]`, row.file);
            formData.append(
                `entries[${index}][registry_number]`,
                row.registryNumber.trim(),
            );
            if (row.title.trim() !== "") {
                formData.append(`entries[${index}][title]`, row.title.trim());
            }
        });

        setError(null);
        upload.mutate(formData, {
            onSuccess: (result) => setReport(result.data.data),
            onError: (err) =>
                setError(getApiError(err) ?? t("boardMeetings.documents.bulkFailed")),
        });
    }

    /**
     * Retry only what failed (review F9): the rows are still held, so the
     * failed files — with their numbers — go back to the entry view and
     * the report is dropped. What landed stays landed; retrying everything
     * would re-import the successes as duplicates.
     */
    function retryFailed() {
        const failedNames = new Set(
            (report?.failed ?? []).map((row) => row.file),
        );

        setRows((previous) =>
            previous.filter((row) => failedNames.has(row.file.name)),
        );
        setReport(null);
        setError(null);
    }

    return (
        report === null ? (
            <ResponsiveDialog
                open={open}
                onOpenChange={(next) => {
                    onOpenChange(next);
                    if (!next) {
                        reset();
                    }
                }}
                size="lg"
                title={<>{t("boardMeetings.documents.bulkTitle")}</>}
                description={<>
                    {t("boardMeetings.documents.bulkDescription")}
                </>}
                footer={
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            {t("common.cancel")}
                        </Button>
                        <Button
                            type="button"
                            onClick={handleSubmit}
                            disabled={upload.isPending || rows.length === 0}
                        >
                            {upload.isPending ? (
                                <IconLoader2
                                    data-icon="inline-start"
                                    className="size-4 animate-spin"
                                />
                            ) : (
                                <IconFileUpload data-icon="inline-start" />
                            )}
                            {t("boardMeetings.documents.bulkUpload")}
                        </Button>
                    </>
                }
            >
                <div className="grid gap-4 py-2">
                    <div className="grid gap-2">
                        <Label>{t("boardMeetings.documents.filesLabel")}</Label>
                        {/* The shared drop target (review F9): drag-and-drop or
                            click — the same surface the imports use, instead
                            of a raw `<input type="file">`. */}
                        <BaseDropzone
                            multiple
                            accept=".pdf,.jpg,.jpeg,.png,.webp"
                            onFilesSelected={(incoming) => addFiles(incoming)}
                        >
                            <DropzoneSurface
                                description={t(
                                    "boardMeetings.documents.acceptHint",
                                )}
                            />
                        </BaseDropzone>
                        <p className="text-xs text-muted-foreground">
                            {t("boardMeetings.documents.bulkHint")}
                        </p>
                    </div>

                    {rows.length > 0 && (
                        <div className="flex max-h-64 flex-col gap-3 overflow-y-auto">
                            {rows.map((row) => (
                                <div
                                    key={row.key}
                                    className="grid gap-2 rounded-lg border p-3"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span
                                            className="truncate text-sm font-medium"
                                            dir="ltr"
                                        >
                                            {row.file.name}
                                        </span>
                                        <div className="flex shrink-0 items-center gap-2">
                                            <span className="text-xs text-muted-foreground">
                                                {formatBytes(row.file.size)}
                                            </span>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="size-7"
                                                onClick={() =>
                                                    removeRow(row.key)
                                                }
                                            >
                                                <IconX className="size-4" />
                                            </Button>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                        <div className="grid gap-1">
                                            <Label>{t("boardMeetings.documents.decisionNumberLabel")}</Label>
                                            <Input
                                                dir="ltr"
                                                placeholder={t("boardMeetings.documents.decisionNumberPlaceholderShort")}
                                                value={row.registryNumber}
                                                onChange={(event) =>
                                                    updateRow(row.key, {
                                                        registryNumber:
                                                            event.target
                                                                .value,
                                                    })
                                                }
                                            />
                                        </div>
                                        <div className="grid gap-1">
                                            <Label>{t("boardMeetings.documents.titleLabel")}</Label>
                                            <Input
                                                value={row.title}
                                                onChange={(event) =>
                                                    updateRow(row.key, {
                                                        title: event.target
                                                            .value,
                                                    })
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {error && (
                        <p className="text-sm text-destructive">{error}</p>
                    )}
                </div>
            </ResponsiveDialog>
        ) : (
            <ResponsiveDialog
                open={open}
                onOpenChange={(next) => {
                    onOpenChange(next);
                    if (!next) {
                        reset();
                    }
                }}
                size="lg"
                title={<>{t("boardMeetings.documents.reportTitle")}</>}
                description={
                    [
                        t("boardMeetings.documents.reportImported", {
                            n: report.imported.length.toLocaleString("fa-IR"),
                        }),
                        report.skipped.length > 0
                            ? t("boardMeetings.documents.reportSkipped", {
                                  n: report.skipped.length.toLocaleString("fa-IR"),
                              })
                            : null,
                        report.failed.length > 0
                            ? t("boardMeetings.documents.reportFailed", {
                                  n: report.failed.length.toLocaleString("fa-IR"),
                              })
                            : null,
                    ]
                        .filter(Boolean)
                        .join(" · ")
                }
                footer={
                    <>
                        {report.failed.length > 0 && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={retryFailed}
                            >
                                <IconRefresh data-icon="inline-start" />
                                {t("boardMeetings.documents.retryFailed")}
                            </Button>
                        )}
                        <Button type="button" onClick={() => onOpenChange(false)}>
                            {t("boardMeetings.documents.reportDone")}
                        </Button>
                    </>
                }
            >
                <div className="flex max-h-64 flex-col gap-2 overflow-y-auto py-2">
                    {report.imported.map((doc, index) => (
                        <div
                            key={doc.usage_id}
                            className="flex items-center justify-between gap-2 rounded-lg border p-2.5"
                        >
                            <div className="flex min-w-0 items-center gap-2">
                                <IconCircleCheck className="size-4 shrink-0 text-emerald-500" />
                                <span
                                    className="truncate text-sm font-medium"
                                    dir={
                                        typeof doc.metadata?.registry_number ===
                                        "string"
                                            ? "ltr"
                                            : "rtl"
                                    }
                                >
                                    {typeof doc.metadata
                                        ?.registry_number === "string"
                                        ? doc.metadata.registry_number
                                        : t("boardMeetings.documents.reportItemLabel", {
                                              n: (index + 1).toLocaleString("fa-IR"),
                                          })}
                                </span>
                            </div>
                            {typeof doc.metadata?.title === "string" && (
                                <span className="shrink-0 truncate text-xs text-muted-foreground">
                                    {doc.metadata.title}
                                </span>
                            )}
                        </div>
                    ))}

                    {report.skipped.map((row) => (
                        <div
                            key={`skipped-${row.file}-${
                                typeof row.metadata.registry_number ===
                                "string"
                                    ? row.metadata.registry_number
                                    : "no-number"
                            }`}
                            className="flex items-center justify-between gap-2 rounded-lg border p-2.5"
                        >
                            <div className="flex min-w-0 items-center gap-2">
                                <IconCircleMinus className="size-4 shrink-0 text-amber-500" />
                                <span
                                    className="truncate text-sm"
                                    dir="ltr"
                                >
                                    {row.file}
                                </span>
                            </div>
                            <span className="shrink-0 text-xs text-muted-foreground">
                                {t("boardMeetings.documents.reportDuplicate")}
                            </span>
                        </div>
                    ))}

                    {report.failed.map((row) => (
                        <div
                            key={`failed-${row.file}-${
                                typeof row.metadata.registry_number ===
                                "string"
                                    ? row.metadata.registry_number
                                    : "no-number"
                            }`}
                            className="flex items-center justify-between gap-2 rounded-lg border p-2.5"
                        >
                            <div className="flex min-w-0 items-center gap-2">
                                <IconCircleX className="size-4 shrink-0 text-red-500" />
                                <span
                                    className="truncate text-sm"
                                    dir="ltr"
                                >
                                    {row.file}
                                </span>
                            </div>
                            <span className="shrink-0 text-xs text-muted-foreground">
                                {row.reason}
                            </span>
                        </div>
                    ))}

                    {report.imported.length === 0 &&
                        report.skipped.length === 0 &&
                        report.failed.length === 0 && (
                            <p className="text-sm text-muted-foreground">
                                {t("boardMeetings.documents.reportNothing")}
                            </p>
                        )}
                </div>
            </ResponsiveDialog>
        )
    );
}
