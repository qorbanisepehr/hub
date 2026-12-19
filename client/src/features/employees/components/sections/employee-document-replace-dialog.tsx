import * as React from "react";
import IconFileUpload from "@tabler/icons-react/icons/IconFileUpload";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import IconX from "@tabler/icons-react/icons/IconX";

import { getApiError } from "@/lib/error-utils";
import { t } from "@/lib/i18n";
import { FILE_UPLOAD } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { FileUpload } from "@/components/ui/file-upload";
import type { EmployeeDocument } from "@/features/employees/hooks/use-employee-documents";
import { useReplaceEmployeeDocument } from "@/features/employees/hooks/use-employee-documents";

type EmployeeDocumentReplaceDialogProps = {
    employeeId: number;
    doc: EmployeeDocument | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

const ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";

function validateReplaceFile(file: File): string | null {
    if (file.size > FILE_UPLOAD.MAX_SIZE) {
        return t("employees.docs.sizeLimit");
    }
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (["pdf", "jpg", "jpeg", "png", "webp"].includes(ext)) return null;
    return t("employees.docs.unsupportedFormat");
}

/**
 * Replace the current employee document. The backend keeps the old document as
 * soft-deleted history and creates a fresh Document for the new file.
 */
export function EmployeeDocumentReplaceDialog({
    employeeId,
    doc,
    open,
    onOpenChange,
}: EmployeeDocumentReplaceDialogProps) {
    const [file, setFile] = React.useState<File | null>(null);
    const [serverError, setServerError] = React.useState<string | null>(null);

    const replaceMutation = useReplaceEmployeeDocument(
        employeeId,
        doc?.usage_id,
    );

    function handleClose(nextOpen: boolean) {
        if (!nextOpen) {
            setFile(null);
            setServerError(null);
        }
        onOpenChange(nextOpen);
    }

    const isSubmitting = replaceMutation.isPending;

    function handleSubmit() {
        if (!file) return;
        setServerError(null);
        replaceMutation.mutate(file, {
                onSuccess: () => {
                    setFile(null);
                    setServerError(null);
                    onOpenChange(false);
                },
                onError: (error: unknown) => {
                    setServerError(
                        getApiError(error) ?? t("employees.docs.replaceError"),
                    );
                },
            });
    }

    return (
        <ResponsiveDialog
            open={open}
            onOpenChange={handleClose}
            title={t("employees.docs.replaceTitle")}
            description={
                doc ? t("employees.docs.replaceDescription", { name: doc.structure_name }) : undefined
            }
        >
            <div className="space-y-4">
                <FileUpload
                    key={doc?.usage_id ?? "none"}
                    multiple={false}
                    showFileList={false}
                    accept={ACCEPT}
                    browseLabel={t("employees.docs.replaceBrowse")}
                    onFilesAccepted={(files) => {
                        const selected = files[0];
                        if (!selected) return;
                        const error = validateReplaceFile(selected);
                        if (error) {
                            setServerError(error);
                            return;
                        }
                        setServerError(null);
                        setFile(selected);
                    }}
                />

                {file && (
                    <div className="flex items-center gap-2 rounded-md border p-2">
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm">{file.name}</p>
                        </div>
                        {!isSubmitting && (
                            <Button
                                variant="ghost"
                                size="icon-xs"
                                onClick={() => setFile(null)}
                            >
                                <IconX className="size-3" />
                            </Button>
                        )}
                    </div>
                )}

                {serverError && (
                    <p className="text-sm text-destructive">{serverError}</p>
                )}

                <Button
                    type="button"
                    disabled={!file || isSubmitting}
                    onClick={handleSubmit}
                >
                    {isSubmitting ? (
                        <IconLoader2 className="size-4 animate-spin" />
                    ) : (
                        <IconFileUpload className="size-4" />
                    )}
                    {t("employees.docs.replaceTitle")}
                </Button>
            </div>
        </ResponsiveDialog>
    );
}
