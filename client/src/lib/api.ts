import axios from "axios";
import { toast } from "sonner";
import { authClient } from "@/features/auth/auth-client";
import { queryClient } from "@/lib/query-client";
import { t } from "@/lib/i18n";

export const api = axios.create({
    baseURL: "/api",
    withCredentials: true,
    withXSRFToken: true,
    headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
    },
});

/** Shared header for multi-part (file upload) requests. */
export const FORM_DATA_HEADERS = { "Content-Type": "multipart/form-data" };

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (axios.isCancel(error)) {
            return Promise.reject(error);
        }

        const status = error.response?.status;

        if (status === 401) {
            authClient.clearSession();
            queryClient.clear();

            if (!window.location.pathname.startsWith("/login")) {
                const redirect = `${window.location.pathname}${window.location.search}`;
                const target = redirect
                    ? `/login?redirect=${encodeURIComponent(redirect)}`
                    : "/login";
                window.location.assign(target);
            }

            return Promise.reject(error);
        }

        if (status === 403) {
            const message =
                error.response?.data?.message ?? t("errors.forbiddenAction");
            toast.error(message);
            return Promise.reject(error);
        }

        if (status === 500) {
            toast.error(t("errors.serverToast"));
            return Promise.reject(error);
        }

        if (!error.response) {
            toast.error(t("errors.networkToast"));
            return Promise.reject(error);
        }

        return Promise.reject(error);
    },
);
