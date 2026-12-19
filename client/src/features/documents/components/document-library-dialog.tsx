import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import IconLibrary from "@tabler/icons-react/icons/IconLibrary";
import IconPlus from "@tabler/icons-react/icons/IconPlus";
import { toast } from "sonner";

import { documentKeys } from "@/lib/query-keys";
import { getApiError } from "@/lib/error-utils";
import { EmptyState } from "@/components/layout/empty-state";
import { formatBytes } from "@/lib/file-utils";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { FileThumbnail } from "@/components/ui/file-thumbnail";
import { getFileIcon } from "@/lib/file-utils";
import { getFileColorClasses } from "@/lib/file-utils";
import { t } from "@/lib/i18n";
import {
    fetchEmployeeDocumentLibrary,
    selectFromLibrary,
} from "@/features/documents/api";
import type { Document } from "@/features/documents/types";

type DocumentLibraryDialogProps = {
    employeeId: number;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

/**
 * The employee's own active documents, listed for reuse. Picking one creates
 * a fresh Document + usage on the same employee (the source stays untouched —
 * the backend never shares identities).
 */
export function DocumentLibraryDialog({
    employeeId,
    open,
    onOpenChange,
}: DocumentLibraryDialogProps) {
    const queryClient = useQueryClient();
    const [selectingId, setSelectingId] = React.useState<number | null>(null);

    const { data: documents, isLoading } = useQuery({
        queryKey: documentKeys.library(employeeId),
        enabled: open,
        queryFn: async () => {
            const { data } = await fetchEmployeeDocumentLibrary(employeeId);
            return data.data;
        },
    });

    const selectMutation = useMutation({
        mutationFn: (sourceDocumentId: number) =>
            selectFromLibrary({
                source_document_id: sourceDocumentId,
                documentable_type: "employee",
                documentable_id: employeeId,
            }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: documentKeys.lists() });
            queryClient.invalidateQueries({
                queryKey: documentKeys.entityDocuments(
                    "employees",
                    String(employeeId),
                ),
            });
            toast.success(t("documents.library.selectedToast"));
            onOpenChange(false);
        },
        onError: (error: unknown) => {
            toast.error(getApiError(error) ?? t("documents.library.selectError"));
        },
    });

    function handleSelect(doc: Document) {
        const sourceId = doc.document_id ?? doc.id;
        setSelectingId(sourceId);
        selectMutation.mutate(sourceId);
    }

    return (
        <ResponsiveDialog
            open={open}
            onOpenChange={onOpenChange}
            title={t("documents.library.title")}
            description={t("documents.library.description")}
        >
            {isLoading ? (
                <div className="space-y-3 py-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                        // oxlint-disable-next-line react/no-array-index-key -- static skeleton placeholders
                        <Skeleton key={i} className="h-14 w-full rounded-lg" />
                    ))}
                </div>
            ) : !documents?.length ? (
                <EmptyState
                    icon={IconLibrary}
                    message={t("documents.library.empty")}
                    variant="compact"
                />
            ) : (
                <div className="max-h-80 space-y-2 overflow-y-auto py-1">
                    {documents.map((doc) => {
                        const sourceId = doc.document_id ?? doc.id;
                        const isImage = doc.mime_type?.startsWith("image/");
                        const isSelecting = selectingId === sourceId;

                        return (
                            <div
                                key={sourceId}
                                className="flex items-center gap-3 rounded-lg border px-3 py-2"
                            >
                                {isImage ? (
                                    <FileThumbnail
                                        file={{
                                            name:
                                                doc.structure_name ??
                                                doc.category?.name ??
                                                "",
                                            type: doc.mime_type ?? "",
                                        }}
                                        previewImageUrl={doc.serve_url}
                                        className="size-10 shrink-0 rounded-md"
                                        previewClassName="aspect-square"
                                    />
                                ) : (
                                    <div
                                        className={cn(
                                            "flex size-10 shrink-0 items-center justify-center rounded-md border",
                                            getFileColorClasses(
                                                doc.mime_type ?? "",
                                            ),
                                        )}
                                    >
                                        {getFileIcon(
                                            doc.mime_type ?? "",
                                            "size-5",
                                        )}
                                    </div>
                                )}
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium">
                                        {doc.structure_name ??
                                            doc.category?.name ??
                                            t("documents.defaultName")}
                                    </p>
                                    <p className="truncate text-xs text-muted-foreground">
                                        {doc.category?.name ?? ""}
                                        {doc.size !== undefined
                                            ? ` — ${formatBytes(doc.size)}`
                                            : ""}
                                    </p>
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={isSelecting}
                                    onClick={() => handleSelect(doc)}
                                >
                                    {isSelecting ? (
                                        <IconLoader2 className="size-4 animate-spin" />
                                    ) : (
                                        <IconPlus className="size-4" />
                                    )}
                                    {t("documents.library.select")}
                                </Button>
                            </div>
                        );
                    })}
                </div>
            )}
        </ResponsiveDialog>
    );
}
