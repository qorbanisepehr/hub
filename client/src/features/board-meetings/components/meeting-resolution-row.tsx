import { useMemo } from "react";
import IconPencil from "@tabler/icons-react/icons/IconPencil";

import { Badge } from "@/components/ui/badge";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import { DocumentPreviewTrigger } from "@/components/documents/document-preview-trigger";
import { toLightboxDocument } from "@/components/documents";
import { t } from "@/lib/i18n";
import { formatBytes, getFileColorClasses, getFileIcon } from "@/lib/file-utils";
import { openPreview } from "@/features/documents/preview-store";
import { useDocumentDelete } from "@/hooks/use-document-delete";
import type { MeetingDocumentDto } from "../types";

/**
 * One resolution as a structured row (review table 7.3): the number it was
 * filed under, the title the meeting gave it, and the scan itself — all
 * read off the same usage the upload wrote, so there is no second list to
 * hold against the documents tab.
 *
 * Preview and deletion are the shared document flows (the same building
 * blocks DocumentFileItem uses), and the pencil opens the quick edit: the
 * PATCH that re-states the filing's number and title in place, without
 * re-uploading the file.
 */
export function MeetingResolutionRow({
    meetingId,
    doc,
    onEdit,
    canEdit,
    canDelete,
}: {
    meetingId: string;
    doc: MeetingDocumentDto;
    onEdit: (doc: MeetingDocumentDto) => void;
    canEdit: boolean;
    canDelete: boolean;
}) {
    const previewDoc = useMemo(() => toLightboxDocument(doc), [doc]);
    const { deleteDocument, isDeleting } = useDocumentDelete({
        entity: "board-meetings",
        uuid: meetingId,
        successMessage: t("documents.deleteSuccessToast"),
        errorMessage: t("documents.deleteErrorToast"),
    });

    const registryNumber =
        typeof doc.metadata?.registry_number === "string"
            ? doc.metadata.registry_number
            : null;
    const title =
        typeof doc.metadata?.title === "string" ? doc.metadata.title : null;

    return (
        <div className="flex items-center gap-3 py-2.5">
            {registryNumber ? (
                <Badge variant="outline" dir="ltr" className="shrink-0 font-mono">
                    {registryNumber}
                </Badge>
            ) : (
                <span className="shrink-0 text-xs text-muted-foreground">
                    {t("boardMeetings.documents.noNumber")}
                </span>
            )}

            <span className="w-2/5 min-w-0 shrink-0 truncate text-sm">
                {title ?? (
                    <span className="text-muted-foreground">
                        {t("boardMeetings.documents.noTitle")}
                    </span>
                )}
            </span>

            <DocumentPreviewTrigger
                onClick={() => openPreview([previewDoc], 0)}
                ariaLabel={t("documents.previewFile", {
                    name: doc.structure_name,
                })}
                className="flex min-w-0 flex-1 items-center gap-2"
            >
                <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded ${getFileColorClasses(doc.mime_type)}`}
                >
                    {getFileIcon(doc.mime_type, "size-4")}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">
                        {doc.structure_name}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                        {doc.size > 0 ? formatBytes(doc.size) : null}
                    </span>
                </span>
            </DocumentPreviewTrigger>

            {canEdit && (
                <button
                    type="button"
                    onClick={() => onEdit(doc)}
                    className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    aria-label={t("boardMeetings.documents.editAction")}
                >
                    <IconPencil className="size-4" />
                </button>
            )}

            {canDelete && (
                <ConfirmDeleteButton
                    iconOnly
                    isPending={isDeleting}
                    onConfirm={() => deleteDocument(doc.usage_id)}
                    ariaLabel={t("documents.deleteFile", {
                        name: doc.structure_name,
                    })}
                    message={t("documents.deleteConfirmMessage", {
                        name: doc.structure_name,
                    })}
                />
            )}
        </div>
    );
}
