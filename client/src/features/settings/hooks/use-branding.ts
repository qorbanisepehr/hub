import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
    deleteBrandingImage,
    updateBranding,
    uploadBrandingImage,
    type BrandingImageKind,
} from "@/features/settings/api";
import { syncThemeLink } from "@/features/settings/theme-link";
import type { BrandingSettings } from "@/features/settings/types";
import type { UpdateBrandingData } from "@/features/settings/types";
import { COMPANY_NAME, COMPANY_SUB_NAME } from "@/lib/brand";
import { getApiError } from "@/lib/error-utils";
import { settingsKeys } from "@/lib/query-keys";
import { t } from "@/lib/i18n";

const FALLBACK_BRANDING: BrandingSettings = {
    name: COMPANY_NAME,
    sub_name: COMPANY_SUB_NAME,
    logo_url: null,
    logotype_url: null,
    favicon_url: null,
    og_image_url: null,
    logo_is_svg: false,
    logotype_is_svg: false,
    primary_color: "#db7868",
    secondary_color: "#1c2538",
    radius: "0.2rem",
    density: "16px",
    font: "arad",
    theme_url: "",
    version: 0,
};

function getInitialBranding(): BrandingSettings {
    // oxlint-disable-next-line no-underscore-dangle -- server-injected global declared outside ts (Blade/bootstrap)
    const injected = window.__BRANDING__;

    return injected
        ? {
              name: injected.name ?? COMPANY_NAME,
              sub_name: injected.sub_name ?? COMPANY_SUB_NAME,
              logo_url: injected.logo_url,
              logotype_url: injected.logotype_url,
              favicon_url: injected.favicon_url,
              og_image_url: injected.og_image_url,
              logo_is_svg: injected.logo_is_svg ?? false,
              logotype_is_svg: injected.logotype_is_svg ?? false,
              primary_color: injected.primary_color ?? "#db7868",
              secondary_color: injected.secondary_color ?? "#1c2538",
              radius: injected.radius ?? "0.2rem",
              density: injected.density ?? "16px",
              font: injected.font ?? "arad",
              theme_url: injected.theme_url ?? "",
              version: injected.version,
          }
        : FALLBACK_BRANDING;
}

function writeBranding(queryClient: QueryClient, branding: BrandingSettings) {
    // The theme tokens live in the server-generated theme.css; swapping the
    // versioned link applies them (colors included) without a reload.
    syncThemeLink(branding.theme_url);
    queryClient.setQueryData(settingsKeys.branding(), branding);
}

/**
 * Current branding. Seeded from the server-injected window.__BRANDING__ payload
 * (set in the Blade layout) and treated as immutable for the session — admin
 * mutations write their response back into the cache so the same tab updates
 * instantly (theme changes apply by swapping the theme.css link); other tabs
 * converge on the next full page load.
 */
export function useBranding() {
    const query = useQuery({
        queryKey: settingsKeys.branding(),
        queryFn: () => getInitialBranding(),
        initialData: getInitialBranding,
        staleTime: Infinity,
        gcTime: Infinity,
    });

    return query;
}

export function useUpdateBranding() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: UpdateBrandingData) =>
            updateBranding(data),
        onSuccess: ({ data }) => writeBranding(queryClient, data.data),
    });
}

export function useUploadBrandingImage(kind: BrandingImageKind) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (file: File) => uploadBrandingImage(kind, file),
        onSuccess: ({ data }) => writeBranding(queryClient, data.data),
    });
}

export function useDeleteBrandingImage(kind: BrandingImageKind) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => deleteBrandingImage(kind),
        onSuccess: ({ data }) => writeBranding(queryClient, data.data),
    });
}

/**
 * Upload/delete handlers + pending state for a single branding image kind,
 * wired to the shared toasts. Used directly by the generic ImageUpload so
 * every new branding image is a one-line config addition.
 */
export function useBrandingImage(kind: BrandingImageKind) {
    const uploadMutation = useUploadBrandingImage(kind);
    const deleteMutation = useDeleteBrandingImage(kind);

    const onUpload = useCallback(
        (file: File) => {
            uploadMutation.mutate(file, {
                onSuccess: () =>
                    toast.success(t("settings.branding.imageSavedToast")),
                onError: (err) => toast.error(getApiError(err)),
            });
        },
        [uploadMutation],
    );

    const onDelete = useCallback(() => {
        deleteMutation.mutate(undefined, {
            onSuccess: () =>
                toast.success(t("settings.branding.imageDeletedToast")),
            onError: (err) => toast.error(getApiError(err)),
        });
    }, [deleteMutation]);

    return {
        onUpload,
        onDelete,
        isPending: uploadMutation.isPending || deleteMutation.isPending,
    };
}
