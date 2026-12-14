import {
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";

import { useEntityDocuments } from "@/hooks/use-entity-documents";
import type { EntityDocument } from "@/hooks/use-entity-documents";
import { documentKeys } from "@/lib/query-keys";
import { getApiError } from "@/lib/error-utils";
import { t } from "@/lib/i18n";
import {
    fetchEmployeeTrashedDocuments,
    forceDeleteEmployeeDocument,
    replaceEmployeeDocument,
    restoreEmployeeDocument,
    type TrashedEmployeeDocument,
} from "@/features/employees/api";

export type EmployeeDocument = EntityDocument;

/**
 * Load the document usages attached to an employee. Unlike the grant-based
 * questionnaire/cv hooks, employees are authenticated so the underlying
 * `useEntityDocuments` switches to the Sanctum-protected API automatically.
 */
export function useEmployeeDocuments(employeeId: number | undefined) {
    return useEntityDocuments(
        "employees",
        employeeId === undefined ? undefined : String(employeeId),
    );
}

/** Trashed (soft-deleted) document usages, loaded while the modal is open. */
export function useEmployeeTrashedDocuments(employeeId: number, enabled: boolean) {
    return useQuery({
        queryKey: documentKeys.trashed("employees", String(employeeId)),
        enabled,
        queryFn: async () => {
            const { data } = await fetchEmployeeTrashedDocuments(employeeId);
            return data.data;
        },
    });
}

/**
 * Restore a soft-deleted usage. The hook owns the trash cache update
 * (the row disappears from the list), the active-list invalidation and
 * the toast; callers keep only their pending-state resets.
 */
export function useRestoreEmployeeDocument(employeeId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (usageId: number) =>
            restoreEmployeeDocument(employeeId, usageId),
        onSuccess: (_, usageId) => {
            queryClient.setQueryData<TrashedEmployeeDocument[]>(
                documentKeys.trashed("employees", String(employeeId)),
                (old) => old?.filter((d) => d.usage_id !== usageId),
            );
            void queryClient.invalidateQueries({
                queryKey: documentKeys.entityDocuments(
                    "employees",
                    String(employeeId),
                ),
            });
            toast.success(t("employees.docs.restored"));
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });
}

/** Permanently delete a soft-deleted usage (same cache contract as restore). */
export function useForceDeleteEmployeeDocument(employeeId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (usageId: number) =>
            forceDeleteEmployeeDocument(employeeId, usageId),
        onSuccess: (_, usageId) => {
            queryClient.setQueryData<TrashedEmployeeDocument[]>(
                documentKeys.trashed("employees", String(employeeId)),
                (old) => old?.filter((d) => d.usage_id !== usageId),
            );
            void queryClient.invalidateQueries({
                queryKey: documentKeys.entityDocuments(
                    "employees",
                    String(employeeId),
                ),
            });
            toast.success(t("employees.docs.deletedForever"));
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });
}

/**
 * Replace a usage's file: the backend keeps the old document as
 * soft-deleted history and creates a fresh one, so both the active and
 * the trash caches are invalidated. The dialog owns closing and field
 * resets through per-call callbacks.
 */
export function useReplaceEmployeeDocument(
    employeeId: number,
    usageId: number | undefined,
) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (selectedFile: File) => {
            const formData = new FormData();
            formData.append("file", selectedFile);
            return replaceEmployeeDocument(employeeId, usageId!, formData);
        },
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: documentKeys.entityDocuments(
                    "employees",
                    String(employeeId),
                ),
            });
            void queryClient.invalidateQueries({
                queryKey: documentKeys.trashed("employees", String(employeeId)),
            });
            toast.success(t("employees.docs.replaced"));
        },
        onError: (error: unknown) => {
            toast.error(getApiError(error) ?? t("employees.docs.replaceError"));
        },
    });
}
