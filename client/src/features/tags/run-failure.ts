import { t } from "@/lib/i18n";

/**
 * The one sentence a failed tag run shows.
 *
 * The server sends a stable reason and an already-localized message; only the
 * message is for a person. A run cached before this contract (or a failure
 * the server could not describe) has no message, so the flow's own generic
 * sentence is the fallback. Neither branch may ever render the raw reason:
 * that is where vendor strings used to leak.
 */
export function tagRunFailureText(
    context: Record<string, unknown>,
    fallbackKey: "boardMeetings.tags.suggestFailed" | "tags.proposeFailed",
): string {
    const message = context["message"];

    return typeof message === "string" && message !== ""
        ? message
        : t(fallbackKey);
}
