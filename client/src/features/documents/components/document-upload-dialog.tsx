import { useState } from "react";
import IconAlertTriangle from "@tabler/icons-react/icons/IconAlertTriangle";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { DocumentUploadForm } from "./document-upload-form";

type DocumentUploadDialogProps = {
    documentableType: string;
    documentableId: number;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

export function DocumentUploadDialog({
    documentableType,
    documentableId,
    open,
    onOpenChange,
}: DocumentUploadDialogProps) {
    const [isDirty, setIsDirty] = useState(false);
    const [confirmClose, setConfirmClose] = useState(false);

    function handleOpenChange(nextOpen: boolean) {
        if (!nextOpen && isDirty) {
            setConfirmClose(true);
            return;
        }
        onOpenChange(false);
    }

    function handleConfirmClose() {
        setConfirmClose(false);
        onOpenChange(false);
    }

    return (
        <>
            <ResponsiveDialog
                open={open}
                onOpenChange={handleOpenChange}
                title={t("documents.upload.title")}
                description={t("documents.upload.description")}
            >
                <DocumentUploadForm
                    documentableType={documentableType}
                    documentableId={documentableId}
                    onSuccess={() => onOpenChange(false)}
                    onDirtyChange={setIsDirty}
                />
            </ResponsiveDialog>

            <ResponsiveDialog
                open={confirmClose}
                onOpenChange={setConfirmClose}
                title={
                    <span className="flex items-center gap-2">
                        <IconAlertTriangle className="size-5 text-orange-500" />
                        {t("documents.upload.unsavedTitle")}
                    </span>
                }
                description={t("documents.upload.unsavedDescription")}
                footer={
                    <>
                        <Button
                            variant="outline"
                            onClick={() => setConfirmClose(false)}
                        >
                            {t("common.back")}
                        </Button>
                        <Button variant="default" onClick={handleConfirmClose}>
                            {t("common.close")}
                        </Button>
                    </>
                }
            />
        </>
    );
}
