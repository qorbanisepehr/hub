import * as React from "react";
import IconCamera from "@tabler/icons-react/icons/IconCamera";
import IconEye from "@tabler/icons-react/icons/IconEye";
import IconFile from "@tabler/icons-react/icons/IconFile";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";

import { BaseDropzone } from "@/components/shared/base-dropzone";
import { Button } from "@/components/ui/button";
import { FileThumbnail } from "@/components/ui/file-thumbnail";
import { toLightboxDocument } from "@/components/documents";
import { openPreview } from "@/features/documents/preview-store";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import type { FileUploadVariantProps } from "../file-upload-field";

export function AvatarVariant({
    containerClass,
    label,
    currentDoc,
    isImage,
    isPending,
    isUploading,
    canUpload,
    effectiveAccept,
    handleFiles,
    actionsEnabled,
    actionsPlacement,
    renderDelete,
    aspectRatio,
    description,
    className,
    required,
}: FileUploadVariantProps & { containerClass: string }) {
    return (
        <div className={cn("flex flex-col items-center gap-2", className)}>
            {label && (
                <span className="text-sm font-medium">
                    {label}
                    {required && (
                        <span className="text-destructive me-0.5">*</span>
                    )}
                </span>
            )}
            <BaseDropzone
                accept={effectiveAccept}
                onFilesSelected={handleFiles}
                disabled={isPending}
                disablePick={!canUpload}
                className={containerClass}
                style={{ aspectRatio: String(aspectRatio ?? 1) }}
            >
                <div
                    className={cn(
                        "group relative flex size-full items-center justify-center overflow-hidden rounded-xl transition-all duration-200",
                        currentDoc
                            ? "ring-2 ring-border hover:ring-ring"
                            : "border-2 border-dashed border-border hover:border-ring hover:bg-muted/50",
                        isPending && "pointer-events-none opacity-60",
                    )}
                >
                    {currentDoc ? (
                        <>
                            {isImage ? (
                                <FileThumbnail
                                    file={{
                                        name: currentDoc.structure_name,
                                        type: currentDoc.mime_type,
                                    }}
                                    previewImageUrl={currentDoc.url}
                                    className="size-full rounded-none border-0"
                                    previewClassName={
                                        aspectRatio
                                            ? undefined
                                            : "aspect-square"
                                    }
                                    previewAspectRatio={aspectRatio}
                                />
                            ) : (
                                <div className="flex size-full flex-col items-center justify-center gap-1 bg-muted p-2">
                                    <IconFile className="size-8 text-muted-foreground" />
                                    <span className="max-w-full truncate text-[10px] text-muted-foreground">
                                        {currentDoc.structure_name}
                                    </span>
                                </div>
                            )}
                            {actionsEnabled && (
                                <div className="absolute inset-0 flex items-center justify-center gap-1 rounded-xl bg-primary/50 opacity-0 transition-opacity group-hover:opacity-100">
                                    <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (currentDoc) {
                                                openPreview(
                                                    [toLightboxDocument(currentDoc)],
                                                    0,
                                                );
                                            }
                                        }}
                                        className="p-1.5 text-primary-foreground"
                                        aria-label={t("viewer.preview")}
                                    >
                                        <IconEye className="size-4" />
                                    </Button>
                                    {actionsPlacement === "overlay" &&
                                        renderDelete(currentDoc, true)}
                                </div>
                            )}
                        </>
                    ) : (
                        /* Deliberately not the shared EmptyState: this slot is
                         * smaller than the compact density (text-[10px], no
                         * vertical padding) to fit the avatar-sized box. */
                        <div className="flex flex-col items-center gap-1 text-muted-foreground">
                            {isUploading ? (
                                <IconLoader2 className="size-6 animate-spin" />
                            ) : (
                                <IconCamera className="size-6" />
                            )}
                            <span className="text-[10px]">
                                {isUploading
                                    ? t("documents.uploading")
                                    : t("uploads.emptyAvatar")}
                            </span>
                        </div>
                    )}
                </div>
            </BaseDropzone>
            {currentDoc && actionsEnabled && actionsPlacement !== "overlay" && (
                <div
                    className={cn(
                        "flex",
                        actionsPlacement === "column"
                            ? "flex-col items-center"
                            : "flex-row items-center gap-1",
                    )}
                >
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => {
                            if (currentDoc) {
                                openPreview([toLightboxDocument(currentDoc)], 0);
                            }
                        }}
                        className="p-1"
                        aria-label={t("viewer.preview")}
                    >
                        <IconEye className="size-4" />
                    </Button>
                    {renderDelete(currentDoc)}
                </div>
            )}
            {description && (
                <p className="max-w-45 text-center text-xs text-muted-foreground">
                    {description}
                </p>
            )}
        </div>
    );
}