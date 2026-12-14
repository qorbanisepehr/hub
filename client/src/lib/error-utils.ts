import { isAxiosError } from "axios";
import { t } from "@/lib/i18n";

/**
 * Extract a human-readable error message from any error.
 * Handles Laravel 422 validation responses, plain error messages,
 * and unknown error types.
 */
export function getApiError(e: unknown): string | null {
    if (isAxiosError(e) && e.response?.data) {
        const data = e.response.data as Record<string, unknown>;

        if (data.errors && typeof data.errors === "object") {
            const messages = Object.values(data.errors)
                .filter(Array.isArray)
                .flat()
                .filter((m): m is string => typeof m === "string");

            if (messages.length > 0) {
                return messages[0].replace(/files\.\d+/g, t("validation.fileShorthand"));
            }
        }

        if (typeof data.message === "string" && data.message) {
            return data.message;
        }
    }

    if (e instanceof Error && e.message) {
        return e.message;
    }

    return e ? t("errors.unknownTitle") : null;
}

/**
 * The HTTP status of a failed request, or null when there wasn't one.
 *
 * For the responses whose *meaning* is in the status rather than in the body:
 * a 409 says the thing being acted on is gone and the caller should re-read,
 * which is a different instruction from "the message says what went wrong".
 * Without this, every caller that needs the distinction reaches into axios
 * itself, and the retry-vs-refresh decision gets written once per feature.
 */
export function getApiErrorStatus(e: unknown): number | null {
    if (isAxiosError(e)) {
        return e.response?.status ?? null;
    }

    return null;
}

/**
 * Extract every server validation message from a submit (422) response,
 * falling back to a single generic message. Shared by all final-submit
 * mutations so their error banners stay identical.
 */
export function getSubmitErrors(e: unknown, fallback: string): string[] {
    if (isAxiosError(e) && e.response?.data?.errors) {
        const serverErrors = Object.values(
            e.response.data.errors as Record<string, unknown>,
        )
            .filter(Array.isArray)
            .flat()
            .filter((m): m is string => typeof m === "string");

        if (serverErrors.length > 0) {
            return serverErrors;
        }
    }

    return [getApiError(e) ?? fallback];
}

