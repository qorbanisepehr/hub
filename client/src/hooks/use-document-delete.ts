import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { publicApi } from "@/lib/public-api";
import { getApiError } from "@/lib/error-utils";
import { documentKeys } from "@/lib/query-keys";
import { isAuthedDocumentEntity } from "@/hooks/use-entity-documents";
import { t } from "@/lib/i18n";

type UseDocumentDeleteOptions = {
    entity: string;
    uuid: string;
    successMessage?: string;
    errorMessage?: string;
};

export function useDocumentDelete({
    entity,
    uuid,
    successMessage = t("uploads.fileDeleted"),
    errorMessage = t("uploads.fileDeleteError"),
}: UseDocumentDeleteOptions) {
    const queryClient = useQueryClient();
    const authed = isAuthedDocumentEntity(entity);
    const docClient = authed ? api : publicApi;

    const deleteMutation = useMutation({
        mutationFn: (usageId: number) =>
            docClient.delete(
                `/${entity}/${uuid}/documents/${usageId}`,
                authed
                    ? {}
                    : { grant: { entity, uuid, purpose: "edit" } },
            ),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: documentKeys.entityDocuments(entity, uuid),
            });
            toast.success(successMessage);
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err) ?? errorMessage);
        },
    });

    return {
        deleteMutation,
        deleteDocument: deleteMutation.mutate,
        isDeleting: deleteMutation.isPending,
    };
}
