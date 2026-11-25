import { useRef, useState } from "react";
import { IconFileUpload } from "@tabler/icons-react";

import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { t } from "@/lib/i18n";
import { useUploadMeetingDocument } from "../hooks";
import { getApiError } from "@/lib/error-utils";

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
    const fileInputRef = useRef<HTMLInputElement>(null);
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
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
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
                    <Input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                        onChange={(e) =>
                            setFile(e.target.files?.[0] ?? null)
                        }
                    />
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
