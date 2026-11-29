import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { t } from "@/lib/i18n";
import { useUpdateMeetingDocument } from "../hooks";
import type { MeetingDocumentDto } from "../types";

/**
 * The quick edit of a resolution's filing (review table 7.3): the number
 * and the title, nothing else — the scan, its category and its notes are
 * not this dialog's to touch. An empty title is submitted as no title,
 * which the server reads as removing it: the same contract the upload's
 * optional title has.
 *
 * The draft is seeded from the row that opened the dialog, and re-seeded
 * on every open, so it can never leak from one filing to the next.
 */
export function MeetingResolutionEditDialog({
    meetingId,
    doc,
    open,
    onOpenChange,
}: {
    meetingId: string;
    doc: MeetingDocumentDto | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const [registryNumber, setRegistryNumber] = useState("");
    const [title, setTitle] = useState("");
    const [error, setError] = useState<string | null>(null);

    const update = useUpdateMeetingDocument(meetingId);

    useEffect(() => {
        if (!open) {
            return;
        }

        setRegistryNumber(
            typeof doc?.metadata?.registry_number === "string"
                ? doc.metadata.registry_number
                : "",
        );
        setTitle(
            typeof doc?.metadata?.title === "string" ? doc.metadata.title : "",
        );
        setError(null);
    }, [open, doc]);

    function handleSubmit() {
        if (registryNumber.trim() === "") {
            setError(t("boardMeetings.documents.decisionNumberRequired"));
            return;
        }

        setError(null);
        update.mutate(
            {
                usageId: doc?.usage_id ?? 0,
                registryNumber: registryNumber.trim(),
                title: title.trim() === "" ? null : title.trim(),
            },
            {
                onSuccess: () => onOpenChange(false),
            },
        );
    }

    return (
        <ResponsiveDialog
            open={open}
            onOpenChange={onOpenChange}
            size="md"
            title={<>{t("boardMeetings.documents.editTitle")}</>}
            description={
                <>{t("boardMeetings.documents.editDescription")}</>
            }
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
                            update.isPending ||
                            !doc ||
                            registryNumber.trim() === ""
                        }
                    >
                        {t("common.save")}
                    </Button>
                </>
            }
        >
            <div className="grid gap-4 py-2">
                <div className="grid gap-2">
                    <Label htmlFor="resolution-registry">
                        {t("boardMeetings.documents.decisionNumberLabel")}
                    </Label>
                    <Input
                        id="resolution-registry"
                        dir="ltr"
                        placeholder={t(
                            "boardMeetings.documents.decisionNumberPlaceholder",
                        )}
                        value={registryNumber}
                        onChange={(e) => setRegistryNumber(e.target.value)}
                    />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="resolution-title">
                        {t("boardMeetings.documents.titleLabel")}
                    </Label>
                    <Input
                        id="resolution-title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                    />
                </div>

                {error && <p className="text-destructive text-sm">{error}</p>}
            </div>
        </ResponsiveDialog>
    );
}
