import {
    type ColumnDef,
    type StockFeatures,
} from "@tanstack/react-table";
import { Link } from "@tanstack/react-router";
import IconDownload from "@tabler/icons-react/icons/IconDownload";
import IconEye from "@tabler/icons-react/icons/IconEye";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTableColumnHeader } from "@/components/data-table/column-header";
import { CV_STATUS_BADGE_VARIANTS, CV_STATUS_LABELS } from "@/features/cv/constants";
import type { Cv, CvStatus } from "@/features/cv/types";
import { t } from "@/lib/i18n";
import { toPersianDate } from "@/lib/date-format";

export const cvBankColumns: ColumnDef<StockFeatures, Cv>[] = [
    {
        id: "full_name",
        accessorFn: (row) => `${row.first_name} ${row.last_name}`,
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title={t("cv.fields.fullName")} />
        ),
        cell: ({ row }) => (
            <Link
                to="/cvs/$id"
                params={{ id: String(row.original.id) }}
                className="text-sm font-medium hover:text-primary transition-colors"
            >
                {row.original.first_name} {row.original.last_name}
            </Link>
        ),
        meta: { displayName: t("cv.fields.fullName") },
    },
    {
        accessorKey: "mobile",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title={t("cv.fields.mobile")} />
        ),
        cell: ({ row }) => (
            <span dir="ltr" className="text-sm">
                {row.getValue("mobile")}
            </span>
        ),
        meta: { displayName: t("cv.fields.mobile") },
    },
    {
        accessorKey: "email",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title={t("cv.fields.email")} />
        ),
        cell: ({ row }) => (
            <span className="text-sm text-muted-foreground">
                {row.getValue("email") ?? "—"}
            </span>
        ),
        meta: { displayName: t("cv.fields.email") },
    },
    {
        accessorKey: "status",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title={t("cv.fields.status")} />
        ),
        cell: ({ row }) => {
            const status = row.getValue("status") as CvStatus;
            return (
                <Badge variant={CV_STATUS_BADGE_VARIANTS[status] ?? "secondary"}>
                    {CV_STATUS_LABELS[status] ?? status}
                </Badge>
            );
        },
        meta: { displayName: t("cv.fields.status") },
    },
    {
        accessorKey: "version",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title={t("cv.fields.version")} />
        ),
        cell: ({ row }) => (
            <span className="text-sm text-muted-foreground">
                {row.getValue("version")}
            </span>
        ),
        meta: { displayName: t("cv.fields.version") },
    },
    {
        accessorKey: "created_at",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title={t("cv.fields.createdAt")} />
        ),
        cell: ({ row }) => {
            const createdAt = row.getValue("created_at") as string | null;
            return (
                <span className="text-sm text-muted-foreground">
                    {createdAt ? toPersianDate(createdAt) : "—"}
                </span>
            );
        },
        meta: { displayName: t("cv.fields.createdAt") },
    },
    {
        id: "actions",
        header: t("common.actions"),
        cell: ({ row }) => {
            const resume = row.original.resume_document;

            return (
                <div className="flex items-center justify-end gap-1">
                    {resume?.download_url && (
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            nativeButton={false}
                            render={
                                <a
                                    href={resume.download_url}
                                    aria-label={t("cv.actions.downloadResume")}
                                    title={t("cv.actions.downloadResume")}
                                />
                            }
                        >
                            <IconDownload className="size-4" />
                        </Button>
                    )}
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        nativeButton={false}
                        render={
                            <Link
                                to="/cvs/$id"
                                params={{ id: String(row.original.id) }}
                            />
                        }
                    >
                        <IconEye className="size-4" />
                    </Button>
                </div>
            );
        },
        enableSorting: false,
        enableHiding: false,
    },
];
