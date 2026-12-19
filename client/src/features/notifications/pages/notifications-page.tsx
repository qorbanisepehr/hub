import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import IconBell from "@tabler/icons-react/icons/IconBell";
import IconCalendarEvent from "@tabler/icons-react/icons/IconCalendarEvent";
import IconCheck from "@tabler/icons-react/icons/IconCheck";
import IconChecklist from "@tabler/icons-react/icons/IconChecklist";
import IconDownload from "@tabler/icons-react/icons/IconDownload";
import IconExternalLink from "@tabler/icons-react/icons/IconExternalLink";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import IconRefresh from "@tabler/icons-react/icons/IconRefresh";
import IconTrash from "@tabler/icons-react/icons/IconTrash";

import { toast } from "sonner";

import { DataTablePage } from "@/components/data-table/data-table-page";
import type { RowAction } from "@/components/shared/row-actions";
import { RecordCard, RecordCardGrid } from "@/components/data-table/record-card";
import { TABLE_AND_CARD_VIEWS, useListView } from "@/components/data-table/list-view";
import { ListPageHeader } from "@/components/layout/list-page-header";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { t } from "@/lib/i18n";
import { downloadQueuedBundle } from "@/features/board-meetings/api";
import { getNotificationColumns } from "@/features/notifications/columns";
import { NOTIFICATION_STATUS_OPTIONS } from "@/features/notifications/constants";
import { notificationBundleToken } from "@/features/notifications/notification-href";
import {
    useDeleteReadNotifications,
    useMarkAllNotificationsRead,
    useMarkNotificationRead,
    useNotifications,
} from "@/features/notifications/hooks";
import { notificationHref } from "@/features/notifications/notification-href";
import { toPersianRelative } from "@/lib/date-format";
import type { AppNotification } from "@/features/notifications/types";
import {
    useDataTable,
    useDataTableUrlState,
} from "@/hooks/use-data-table-page";
import type { TableColumnFilterConfig } from "@/hooks/use-table-url-state";
import {
    EXPORT_MIME_TYPES,
    exportDateStamp,
    saveBlobResponse,
} from "@/lib/download";
import { notificationKeys } from "@/lib/query-keys";

const route = getRouteApi("/protected/notifications");

const COLUMN_FILTERS: TableColumnFilterConfig[] = [
    // Boolean-table filter: `unread=1` / `unread=0` (no negation).
    { columnId: "unread", searchKey: "unread", type: "string" },
];

function isRead(notification: AppNotification): boolean {
    return notification.read_at !== null;
}

export function NotificationsPage() {
    const queryClient = useQueryClient();
    const search = route.useSearch();
    const navigate = route.useNavigate();

    const listView = useListView({ search, navigate });

    const url = useDataTableUrlState({
        search: search as unknown as Record<string, unknown>,
        navigate,
        urlState: {
            columnFilters: COLUMN_FILTERS,
        },
    });

    const { ensurePageInRange } = url;
    const activeUnread = url.activeValue("unread");

    const { data, isLoading, isError, isFetching } = useNotifications({
        page: url.pagination.pageIndex + 1,
        per_page: url.pagination.pageSize,
        unread:
            activeUnread === "1"
                ? true
                : activeUnread === "0"
                  ? false
                  : undefined,
    });

    const markRead = useMarkNotificationRead();
    const markAll = useMarkAllNotificationsRead();
    const deleteRead = useDeleteReadNotifications();
    const [deleteReadOpen, setDeleteReadOpen] = useState(false);

    /** Navigate to a notification's real destination and mark it read. */
    const openNotification = (notification: AppNotification) => {
        const href = notificationHref(notification);

        if (href) {
            // Opening the destination is what reads it: the shell sweeps the
            // notifications pointing at the page being entered, so marking it
            // here as well would only race that sweep with a second request.
            void navigate({ to: href });

            return;
        }

        // A notification with no page of its own is read where it is; sending
        // the reader to the center they are already looking at would be a move
        // that changes nothing on screen.
        if (notification.read_at === null) {
            markRead.mutate(notification.id);
        }
    };

    const tableData = data?.data ?? [];
    const meta = data?.meta;

    /**
     * Fetch a bundle the queue built. Keyed by token rather than by row, so two
     * bundle notifications on the same page each get their own spinner and a
     * failure names the bundle that failed rather than "the download".
     */
    const [downloadingToken, setDownloadingToken] = useState<string | null>(
        null,
    );

    const downloadBundle = async (token: string) => {
        setDownloadingToken(token);

        try {
            const response = await downloadQueuedBundle(token);

            saveBlobResponse(
                response,
                `board-meetings-${exportDateStamp()}.zip`,
                EXPORT_MIME_TYPES.zip,
            );
        } catch {
            // Almost always the 24-hour window having passed, which is the one
            // expiry the reader can do something about — so the message says so
            // instead of leaving them to wonder whether to try again.
            toast.error(t("notifications.bundleGone"), {
                description: t("notifications.bundleRetention"),
            });
        } finally {
            setDownloadingToken(null);
        }
    };

    const columns = getNotificationColumns({
        onMarkRead: (id) => markRead.mutate(id),
        isMarkingRead: (id) => markRead.isPending && markRead.variables === id,
        onOpenNotification: openNotification,
        onDownloadBundle: (token) => void downloadBundle(token),
        isDownloadingBundle: (token) => downloadingToken === token,
    });

    const table = useDataTable({
        columns,
        data: tableData,
        meta,
        url,
    });

    // The card must offer what the row offers: open, mark read, and the
    // bundle download when this notification carries one. "باز کردن" is only
    // offered when there is somewhere to open — a notification without a
    // destination is read in place, not navigated to.
    const cardActions = (notification: AppNotification): RowAction[] => {
        const token = notificationBundleToken(notification);
        const unread = notification.read_at === null;
        const hasDestination = notificationHref(notification) !== null;

        return [
            ...(hasDestination
                ? [
                      {
                          icon: <IconExternalLink className="size-4" />,
                          label: t("notifications.open"),
                          onClick: () => openNotification(notification),
                      } satisfies RowAction,
                  ]
                : []),
            ...(unread
                ? [
                      {
                          icon: <IconCheck className="size-4" />,
                          label: t("notifications.markRead"),
                          onClick: () => markRead.mutate(notification.id),
                      } satisfies RowAction,
                  ]
                : []),
            ...(token !== null
                ? [
                      {
                          icon: <IconDownload className="size-4" />,
                          label: t("notifications.downloadBundle"),
                          onClick: () => void downloadBundle(token),
                          disabled: downloadingToken === token,
                      } satisfies RowAction,
                  ]
                : []),
        ];
    };

    useEffect(() => {
        if (!isLoading && meta) {
            ensurePageInRange(table.getPageCount());
        }
    }, [table, ensurePageInRange, isLoading, meta]);

    return (
        <>
            <DataTablePage
                table={table}
                meta={meta}
                isLoading={isLoading}
                isError={isError}
                title={t("notifications.title")}
                totalLabel={t("notifications.unit")}
                icon={IconBell}
                header={
                    <ListPageHeader
                        title={t("notifications.title")}
                        description={t("notifications.description")}
                    />
                }
                columnFilters={url.columnFilters}
                onColumnFiltersChange={url.onColumnFiltersChange}
                filterFields={[
                    {
                        id: "unread",
                        label: t("notifications.readStatus"),
                        type: "select",
                        options: NOTIFICATION_STATUS_OPTIONS,
                    },
                ]}
                actions={[
                    {
                        id: "read-all",
                        label: t("notifications.readAll"),
                        icon: IconChecklist,
                        onClick: () => markAll.mutate(),
                        disabled:
                            markAll.isPending || !(meta && meta.total > 0),
                    },
                    {
                        id: "delete-read",
                        label: t("notifications.deleteRead"),
                        icon: IconTrash,
                        destructive: true,
                        onClick: () => setDeleteReadOpen(true),
                        // Nothing to delete on a page that holds no read rows;
                        // gating on the page total kept it enabled on every page
                        // of unread notifications.
                        disabled:
                            deleteRead.isPending || !tableData.some(isRead),
                    },
                    {
                        id: "refresh",
                        label: t("notifications.reload"),
                        icon: IconRefresh,
                        onClick: () =>
                            queryClient.invalidateQueries({
                                queryKey: notificationKeys.all,
                            }),
                        disabled: isFetching,
                    },
                ]}
                emptyMessage={t("notifications.empty")}
                onRetry={() =>
                    queryClient.invalidateQueries({
                        queryKey: notificationKeys.all,
                    })
                }
                colSpan={columns.length}
                views={TABLE_AND_CARD_VIEWS}
                view={listView.view}
                onViewChange={listView.setView}
                renderView={(mode) =>
                    mode === "card" ? (
                        <RecordCardGrid>
                            {tableData.map((notification) => {
                                const unread = notification.read_at === null;
                                return (
                                    <RecordCard
                                        key={notification.id}
                                        title={notification.title}
                                        subtitle={
                                            notification.body ?? undefined
                                        }
                                        icon={IconBell}
                                        badges={[
                                            {
                                                label: unread
                                                    ? t("notifications.unread")
                                                    : t("notifications.read"),
                                                tone: unread
                                                    ? "warning"
                                                    : "outline",
                                            },
                                        ]}
                                        items={[
                                            {
                                                icon: IconCalendarEvent,
                                                label: toPersianRelative(
                                                    notification.created_at,
                                                ),
                                            },
                                        ]}
                                        actions={cardActions(notification)}
                                    />
                                );
                            })}
                        </RecordCardGrid>
                    ) : null
                }
            />

            <ResponsiveDialog
                open={deleteReadOpen}
                onOpenChange={setDeleteReadOpen}
                title={t("notifications.deleteReadTitle")}
                description={t("notifications.deleteReadDescription")}
                footer={
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDeleteReadOpen(false)}
                        >
                            {t("common.cancel")}
                        </Button>
                        <Button
                            variant="destructive"
                            disabled={deleteRead.isPending}
                            onClick={() => {
                                // The dialog asked "delete all read ones"; once
                                // that is done, show the result rather than
                                // leaving read rows on screen that are gone.
                                deleteRead.mutate(undefined, {
                                    onSuccess: (response) => {
                                        const deleted =
                                            response.data.data.deleted;

                                        toast.success(
                                            deleted === 0
                                                ? t("notifications.deleteReadNone")
                                                : t("notifications.deleteReadDone", {
                                                      count: deleted.toLocaleString("fa-IR"),
                                                  }),
                                        );
                                    },
                                    onError: () => {
                                        toast.error(
                                            t("notifications.deleteReadFailed"),
                                        );
                                    },
                                });
                                setDeleteReadOpen(false);
                            }}
                        >
                            {deleteRead.isPending ? (
                                <IconLoader2 className="size-4 animate-spin" />
                            ) : (
                                <IconTrash className="size-4" />
                            )}
                            {t("notifications.deleteRead")}
                        </Button>
                    </>
                }
            >
                <p className="text-sm leading-relaxed text-muted-foreground">
                    {t("notifications.deleteReadBody")}
                </p>
            </ResponsiveDialog>
        </>
    );
}
