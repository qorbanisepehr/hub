import * as React from "react";
import { IconArrowBackUp, IconLoader2, IconTrashOff } from "@tabler/icons-react";

import { EmptyState } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { toPersianDate } from "@/lib/date-format";
import { t } from "@/lib/i18n";
import {
    useEmployeeTrashedDocuments,
    useForceDeleteEmployeeDocument,
    useRestoreEmployeeDocument,
} from "@/features/employees/hooks/use-employee-documents";
import { ConfirmDeleteActions } from "@/features/documents/components/confirm-delete-actions";

type EmployeeDocumentTrashModalProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    employeeId: number;
};

export function EmployeeDocumentTrashModal({
    open,
    onOpenChange,
    employeeId,
}: EmployeeDocumentTrashModalProps) {
    const [confirmingDeleteId, setConfirmingDeleteId] = React.useState<
        number | null
    >(null);
    const [restoringIds, setRestoringIds] = React.useState<Set<number>>(
        new Set(),
    );
    const [forceDeletingIds, setForceDeletingIds] = React.useState<Set<number>>(
        new Set(),
    );

    const { data: trashedDocuments, isLoading } = useEmployeeTrashedDocuments(
        employeeId,
        open,
    );

    const restoreMutation = useRestoreEmployeeDocument(employeeId);
    const forceDeleteMutation = useForceDeleteEmployeeDocument(employeeId);

    function handleRestore(usageId: number) {
        setRestoringIds((prev) => new Set(prev).add(usageId));
        restoreMutation.mutate(usageId, {
            onSettled: () => setRestoringIds(new Set()),
        });
    }

    function handleStartForceDelete(usageId: number) {
        setConfirmingDeleteId(usageId);
    }

    function handleCancelForceDelete() {
        setConfirmingDeleteId(null);
    }

    function handleConfirmForceDelete(usageId: number) {
        setConfirmingDeleteId(null);
        setForceDeletingIds((prev) => new Set(prev).add(usageId));
        forceDeleteMutation.mutate(usageId, {
            onSettled: () => setForceDeletingIds(new Set()),
        });
    }

    return (
        <ResponsiveDialog
            open={open}
            onOpenChange={onOpenChange}
            title={t("employees.docs.trashTitle")}
            description={t("employees.docs.trashDescription")}
        >
            {isLoading ? (
                <div className="space-y-3 py-4">
                    {Array.from({ length: 2 }).map((_, i) => (
                        // oxlint-disable-next-line react/no-array-index-key -- static skeleton placeholders
                        <Skeleton key={i} className="h-12 w-full rounded-lg" />
                    ))}
                </div>
            ) : !trashedDocuments?.length ? (
                <EmptyState
                    icon={IconTrashOff}
                    message={t("employees.docs.trashEmpty")}
                    variant="compact"
                />
            ) : (
                <div className="divide-y">
                    {trashedDocuments.map((doc) => {
                        const isRestoring = restoringIds.has(doc.usage_id);
                        const isForceDeleting = forceDeletingIds.has(
                            doc.usage_id,
                        );
                        const isConfirming =
                            confirmingDeleteId === doc.usage_id;

                        return (
                            <div
                                key={doc.usage_id}
                                className="flex items-center justify-between gap-3 py-3"
                            >
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium">
                                        {doc.structure_name}
                                    </p>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        {doc.field_key
                                            ? `${doc.field_key} — `
                                            : ""}
                                        {doc.deleted_at
                                            ? toPersianDate(doc.deleted_at)
                                            : ""}
                                    </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-1">
                                    <Button
                                        variant="ghost"
                                        size="icon-xs"
                                        onClick={() => handleRestore(doc.usage_id)}
                                        disabled={isRestoring}
                                        aria-label={t("employees.docs.restoreAria", { name: doc.structure_name })}
                                    >
                                        {isRestoring ? (
                                            <IconLoader2 className="size-3.5 animate-spin" />
                                        ) : (
                                            <IconArrowBackUp className="size-3.5" />
                                        )}
                                    </Button>
                                    {isConfirming ? (
                                        <ConfirmDeleteActions
                                            docId={doc.usage_id}
                                            isPending={isForceDeleting}
                                            onConfirm={handleConfirmForceDelete}
                                            onCancel={handleCancelForceDelete}
                                        />
                                    ) : (
                                        <Button
                                            variant="ghost"
                                            size="icon-xs"
                                            onClick={() =>
                                                handleStartForceDelete(
                                                    doc.usage_id,
                                                )
                                            }
                                            disabled={isForceDeleting}
                                            aria-label={t("employees.docs.deleteForeverAria", { name: doc.structure_name })}
                                        >
                                            {isForceDeleting ? (
                                                <IconLoader2 className="size-3.5 animate-spin" />
                                            ) : (
                                                <IconTrashOff className="size-3.5" />
                                            )}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </ResponsiveDialog>
    );
}
