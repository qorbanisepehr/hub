import IconDownload from "@tabler/icons-react/icons/IconDownload";

import {
    Attachment,
    AttachmentAction,
    AttachmentActions,
    AttachmentContent,
    AttachmentMedia,
    AttachmentTitle,
    AttachmentTrigger,
} from "@/components/ui/attachment";
import { DocumentThumbnail } from "@/components/documents";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import { t } from "@/lib/i18n";
import { buildParentPath, getExactCategoryName, getDocOriginalName } from "@/features/documents/types";
import type { Document, DocumentCategory } from "@/features/documents/types";

export function CardAttachmentItem({
    doc,
    categories,
    isDeleting,
    onPreview,
    onDownload,
    onConfirmDelete,
}: {
    doc: Document;
    categories?: DocumentCategory[];
    isDeleting: boolean;
    onPreview: (doc: Document) => void;
    onDownload: (doc: Document) => void;
    onConfirmDelete: (id: number) => void;
}) {
    const originalName = getDocOriginalName(doc);

    return (
        <Attachment size="default" orientation="vertical">
            <AttachmentTrigger onClick={() => onPreview(doc)} />
            <AttachmentMedia variant="image" className="p-0">
                <DocumentThumbnail
                    document={doc}
                    variant="icon"
                    size="lg"
                    className="size-full rounded-none border-0"
                />
            </AttachmentMedia>
            <AttachmentContent>
                <AttachmentTitle>{originalName}</AttachmentTitle>
                {categories && (
                    <div className="text-xs text-muted-foreground truncate mt-0.5">
                        <span>{getExactCategoryName(categories, doc.document_category_id)}</span>
                        {buildParentPath(categories, doc.document_category_id) && (
                            <span className="ms-1 opacity-60">
                                ({buildParentPath(categories, doc.document_category_id)})
                            </span>
                        )}
                    </div>
                )}
            </AttachmentContent>
            <AttachmentActions>
                <AttachmentAction
                    onClick={(e) => {
                        e.stopPropagation();
                        onDownload(doc);
                    }}
                    aria-label={t("documents.downloadFile", { name: originalName })}
                >
                    <IconDownload className="size-3.5" />
                </AttachmentAction>
                <ConfirmDeleteButton
                    iconOnly
                    size="icon-xs"
                    stopPropagation
                    ariaLabel={t("documents.deleteFile", { name: originalName })}
                    message={t("documents.deleteConfirmMessage", { name: originalName })}
                    onConfirm={() => onConfirmDelete(doc.id)}
                    isPending={isDeleting}
                />
            </AttachmentActions>
        </Attachment>
    );
}
