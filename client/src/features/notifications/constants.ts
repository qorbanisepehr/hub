import { t } from "@/lib/i18n";

/** Select options for the list's read-status filter (`?unread=1|0`). */
export const NOTIFICATION_STATUS_OPTIONS = [
    { value: "1", label: t("notifications.filterUnread") },
    { value: "0", label: t("notifications.filterRead") },
] as const;
