"use client";

import { useMemo } from "react";
import { IconReplace } from "@tabler/icons-react";

import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import { FileThumbnail } from "@/components/ui/file-thumbnail";
import { getFileIcon } from "@/lib/file-utils";
import { getFileColorClasses } from "@/lib/file-utils";
import type { EntityDocument } from "@/hooks/use-entity-documents";
import { toLightboxDocument } from "@/components/documents";
import { openPreview } from "@/features/documents/preview-store";
import { useDocumentDelete } from "@/hooks/use-document-delete";
import { DocumentPreviewTrigger } from "@/components/documents/document-preview-trigger";

type DocumentFileItemProps = {
    uuid: string;
    doc: EntityDocument;
    /** Grant entity the delete targets. Defaults to "questionnaire". */
    entity?: string;
    /** "row": name + subtitle next to thumbnail (FileUploadField); "compact": thumbnail with a label row below (orphan entries) */
    layout?: "row" | "compact";
    /** Row layout: secondary text under the file name */
    subtitle?: string | null;
    /** Compact layout: text shown under the thumbnail */
    label?: string | null;
    thumbnailSize?: string;
    /** Whether to show the delete action button. Defaults to true. */
    actionsEnabled?: boolean;
    /** When provided, renders a "replace" action that invokes this callback. */
    onReplace?: (doc: EntityDocument) => void;
    className?: string;
};

export function DocumentFileItem({
    uuid,
    doc,
    entity = "questionnaire",
    layout = "row",
    subtitle,
    label,
    thumbnailSize = "size-10",
    actionsEnabled = true,
    onReplace,
    className,
}: DocumentFileItemProps) {
    const previewDoc = useMemo(() => toLightboxDocument(doc), [doc]);
    const { deleteDocument, isDeleting } = useDocumentDelete({
        entity,
        uuid,
        successMessage: t("documents.deleteSuccessToast"),
        errorMessage: t("documents.deleteErrorToast"),
    });

    const isImage = doc.mime_type.startsWith("image/");

    const thumbnail = isImage ? (
        <FileThumbnail
            file={{ name: doc.structure_name, type: doc.mime_type }}
            previewImageUrl={doc.url}
            className={cn(thumbnailSize, "shrink-0 rounded-none border-0")}
            previewClassName="aspect-square"
        />
    ) : (
        <div
            className={cn(
                "flex shrink-0 items-center justify-center rounded",
                getFileColorClasses(doc.mime_type),
                thumbnailSize,
            )}
        >
            {getFileIcon(doc.mime_type, thumbnailSize === "size-10" ? "size-5" : "size-6")}
        </div>
    );

    const showPreview = () => openPreview([previewDoc], 0);

    if (layout === "compact") {
        return (
            <>
                <div className={cn("flex flex-col items-start gap-0.5", className)}>
                    <DocumentPreviewTrigger
                        onClick={showPreview}
                        ariaLabel={t("documents.previewFile", {
                            name: doc.structure_name,
                        })}
                        className="flex items-center gap-1 px-1 py-0.5"
                    >
                        {thumbnail}
                        {label && (
                            <span className="text-[10px] text-muted-foreground">
                                {label}
                            </span>
                        )}
                    </DocumentPreviewTrigger>
                    <div className="flex items-center gap-1 px-1">
                        {onReplace && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onReplace(doc);
                                }}
                                className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                                aria-label={t("documents.replaceFile", {
                                    name: doc.structure_name,
                                })}
                            >
                                <IconReplace className="size-3.5" />
                            </button>
                        )}
                        {actionsEnabled && (
                            <ConfirmDeleteButton
                                iconOnly
                                isPending={isDeleting}
                                onConfirm={() => deleteDocument(doc.usage_id)}
                                ariaLabel={t("documents.deleteFile", { name: doc.structure_name })}
                                message={t("documents.deleteConfirmMessage", { name: doc.structure_name })}
                            />
                        )}
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <div className={cn("flex items-center gap-3", className)}>
                <DocumentPreviewTrigger
                    onClick={showPreview}
                    ariaLabel={t("documents.previewFile", {
                        name: doc.structure_name,
                    })}
                    className="flex min-w-0 flex-1 items-center gap-3"
                >
                    {thumbnail}
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">{doc.structure_name}</p>
                        {subtitle && (
                            <p className="text-xs text-muted-foreground">
                                {subtitle}
                            </p>
                        )}
                    </div>
                </DocumentPreviewTrigger>
                {onReplace && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onReplace(doc);
                        }}
                        className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                        aria-label={t("documents.replaceFile", {
                            name: doc.structure_name,
                        })}
                    >
                        <IconReplace className="size-4" />
                    </button>
                )}
                {actionsEnabled && (
                    <ConfirmDeleteButton
                        iconOnly
                        isPending={isDeleting}
                        onConfirm={() => deleteDocument(doc.usage_id)}
                        ariaLabel={t("documents.deleteFile", { name: doc.structure_name })}
                        message={t("documents.deleteConfirmMessage", { name: doc.structure_name })}
                    />
                )}
            </div>
        </>
    );
}
