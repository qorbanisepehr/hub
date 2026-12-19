import { useState } from "react";
import IconFileUpload from "@tabler/icons-react/icons/IconFileUpload";
import IconX from "@tabler/icons-react/icons/IconX";

import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BaseDropzone } from "@/components/shared/base-dropzone";
import { DropzoneSurface } from "@/components/shared/dropzone-surface";
import { t } from "@/lib/i18n";
import { useUploadMeetingDocument } from "../hooks";
import { getApiError } from "@/lib/error-utils";
import { formatBytes } from "@/lib/file-utils";

/** Upload dialog: file + required registry number (category is fixed server-side). */
export function MeetingUploadDialog({
    meetingId,
    open,
    onOpenChange,
    isPending,
}: {
    meetingId: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    isPending: boolean;
}) {
    const [file, setFile] = useState<File | null>(null);
    const [registryNumber, setRegistryNumber] = useState("");
    const [title, setTitle] = useState("");
    const [notes, setNotes] = useState("");
    const [error, setError] = useState<string | null>(null);

    const upload = useUploadMeetingDocument(meetingId);

    function reset() {
        setFile(null);
        setRegistryNumber("");
        setTitle("");
        setNotes("");
        setError(null);
    }

    function handleSubmit() {
        if (!file) {
            setError(t("boardMeetings.documents.fileRequired"));
            return;
        }

        if (registryNumber.trim() === "") {
            setError(t("boardMeetings.documents.decisionNumberRequired"));
            return;
        }

        const formData = new FormData();
        formData.append("file", file);
        formData.append("registry_number", registryNumber.trim());
        if (title.trim() !== "") {
            formData.append("title", title.trim());
        }
        if (notes.trim() !== "") {
            formData.append("notes", notes.trim());
        }

        setError(null);
        upload.mutate(formData, {
            onSuccess: () => {
                reset();
                onOpenChange(false);
            },
            onError: (err) =>
                setError(getApiError(err) ?? t("boardMeetings.documents.uploadFailed")),
        });
    }

    return (
        <ResponsiveDialog
            open={open} onOpenChange={onOpenChange}
            size="md"
            title={<>{t("boardMeetings.documents.uploadTitle")}</>}
            description={<>
                {t("boardMeetings.documents.uploadDescription")}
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
                        disabled={
                            isPending ||
                            !file ||
                            registryNumber.trim() === ""
                        }
                    >
                        <IconFileUpload data-icon="inline-start" />
                        {t("boardMeetings.documents.uploadAction")}
                    </Button>
                </>
            }
        >
            <div className="grid gap-4 py-2">
                <div className="grid gap-2">
                    <Label>{t("boardMeetings.documents.fileLabel")}</Label>
                    {/* The shared drop target (review F9): drag-and-drop or
                        click, the same surface the imports use — no raw
                        `<input type="file">` here anymore. */}
                    <BaseDropzone
                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                        onFilesSelected={(incoming) => {
                            setFile(incoming[0] ?? null);
                            setError(null);
                        }}
                    >
                        {file ? (
                            <div className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2.5">
                                <div className="flex min-w-0 items-center gap-2">
                                    <IconFileUpload className="size-4 shrink-0 text-muted-foreground" />
                                    <span className="truncate text-sm" dir="ltr">
                                        {file.name}
                                    </span>
                                    <span className="shrink-0 text-xs text-muted-foreground">
                                        {formatBytes(file.size)}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        setFile(null);
                                    }}
                                    className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                                    aria-label={t("uploads.removeFile")}
                                >
                                    <IconX className="size-4" />
                                </button>
                            </div>
                        ) : (
                            <DropzoneSurface
                                description={t(
                                    "boardMeetings.documents.acceptHint",
                                )}
                            />
                        )}
                    </BaseDropzone>
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="meeting-doc-registry">
                        {t("boardMeetings.documents.decisionNumberLabel")}
                    </Label>
                    <Input
                        id="meeting-doc-registry"
                        dir="ltr"
                        placeholder={t("boardMeetings.documents.decisionNumberPlaceholder")}
                        value={registryNumber}
                        onChange={(e) =>
                            setRegistryNumber(e.target.value)
                        }
                    />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="meeting-doc-title">
                        {t("boardMeetings.documents.titleLabel")}
                    </Label>
                    <Input
                        id="meeting-doc-title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                    />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="meeting-doc-notes">
                        {t("boardMeetings.documents.noteLabel")}
                    </Label>
                    <Textarea
                        id="meeting-doc-notes"
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                    />
                </div>

                {error && (
                    <p className="text-destructive text-sm">{error}</p>
                )}
            </div>
        </ResponsiveDialog>
    );
}
