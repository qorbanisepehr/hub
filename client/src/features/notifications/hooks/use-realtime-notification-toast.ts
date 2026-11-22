import { useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { notificationHref } from "@/features/notifications/notification-href";
import { t } from "@/lib/i18n";
import type { AppNotification } from "@/features/notifications/types";

/**
 * Fallback destination when the resource type has no dedicated page yet
 * (architecture §25 — the notification center always exists).
 */
const NOTIFICATION_CENTER_PATH = "/notifications";

/** True when the browser supports OS notifications with granted access. */
function canShowOsNotification(): boolean {
    return (
        typeof Notification !== "undefined" &&
        Notification.permission === "granted"
    );
}

/**
 * True once a permission request was raised in this session, so repeated
 * dismissals do not keep prompting (explicit denials are never re-asked).
 */
let permissionAsked = false;

/**
 * Renders a realtime notification the way the user chose: an OS-level
 * desktop notification while the tab is hidden, an in-app sonner toast
 * otherwise. When the OS path is unavailable or permission is denied,
 * the in-app toast is the graceful fallback (it persists in the DOM, so a
 * returning user still sees it — architecture §29, §30).
 *
 * Both surfaces open the same destination. A toast that only announced
 * something and then vanished was a dead end exactly when the person was
 * looking at it; its «مشاهده» action now goes where the notification points.
 *
 * The first hidden-tab notification asks for permission only if it is still
 * pending; clicking the OS notification opens the resource deep link (or the
 * notification center when the resource type has no dedicated page).
 */
export function useRealtimeNotificationToast() {
    const navigate = useNavigate();

    return useCallback(
        (notification: AppNotification): void => {
            // Real destinations navigate directly; the rest falls back to the
            // notification center (architecture §53).
            const href =
                notificationHref(notification) ?? NOTIFICATION_CENTER_PATH;

            const open = (): void => {
                void navigate({ to: href });
            };

            const showInAppToast = (): void => {
                toast(notification.title, {
                    description: notification.body ?? undefined,
                    duration: 8000,
                    action: {
                        label: t("notifications.view"),
                        onClick: open,
                    },
                });
            };

            const showOsNotification = (): void => {
                if (typeof Notification === "undefined") {
                    return;
                }

                const instance = new Notification(notification.title, {
                    body: notification.body ?? undefined,
                    tag: notification.id,
                });
                instance.addEventListener("click", (): void => {
                    instance.close();
                    window.focus();
                    open();
                });
            };

            if (document.visibilityState !== "hidden") {
                showInAppToast();
                return;
            }

            if (canShowOsNotification()) {
                showOsNotification();
                return;
            }

            if (
                !permissionAsked &&
                typeof Notification !== "undefined" &&
                Notification.permission === "default"
            ) {
                permissionAsked = true;
                void Notification.requestPermission().then((permission) => {
                    if (permission === "granted") {
                        showOsNotification();
                    } else {
                        showInAppToast();
                    }
                });
                return;
            }

            showInAppToast();
        },
        [navigate],
    );
}
