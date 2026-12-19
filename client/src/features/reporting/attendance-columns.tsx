import { type ColumnDef, type StockFeatures } from "@tanstack/react-table";
import { DataTableColumnHeader } from "@/components/data-table/column-header";
import { toPersianDate, toPersianTime } from "@/lib/date-format";
import { t } from "@/lib/i18n";
import type { AttendanceRecordDto } from "./types";

const faNumber = new Intl.NumberFormat("fa-IR");

/** Compact worked-time format for the table cell. */
function formatWorkedMinutes(minutes: number | null): string {
    if (minutes === null) return "—";
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (hours === 0)
        return t("reporting.workedMinutes.minutes", {
            n: faNumber.format(rest),
        });
    if (rest === 0)
        return t("reporting.workedMinutes.hours", {
            n: faNumber.format(hours),
        });
    return t("reporting.workedMinutes.hoursAndMinutes", {
        hours: faNumber.format(hours),
        minutes: faNumber.format(rest),
    });
}

/** Attendance columns: تاریخ / ورود / خروج / کارکرد — `date` is sortable. */
export const attendanceColumns: ColumnDef<StockFeatures, AttendanceRecordDto>[] = [
    {
        accessorKey: "date",
        header: ({ column }) => (
            <DataTableColumnHeader
                column={column}
                title={t("reporting.fields.date")}
            />
        ),
        cell: ({ row }) => (
            <span className="text-sm font-medium">
                {toPersianDate(row.original.date)}
            </span>
        ),
        meta: { displayName: t("reporting.fields.date") },
    },
    {
        accessorKey: "entry_at",
        header: () => (
            <span className="text-sm font-medium">
                {t("reporting.fields.entry")}
            </span>
        ),
        cell: ({ row }) => (
            <span className="text-sm text-muted-foreground">
                {toPersianTime(row.original.entry_at)}
            </span>
        ),
        meta: { displayName: t("reporting.fields.entry") },
    },
    {
        accessorKey: "exit_at",
        header: () => (
            <span className="text-sm font-medium">
                {t("reporting.fields.exit")}
            </span>
        ),
        cell: ({ row }) => (
            <span className="text-sm text-muted-foreground">
                {toPersianTime(row.original.exit_at)}
            </span>
        ),
        meta: { displayName: t("reporting.fields.exit") },
    },
    {
        accessorKey: "worked_minutes",
        header: () => (
            <span className="text-sm font-medium">
                {t("reporting.fields.worked")}
            </span>
        ),
        cell: ({ row }) => (
            <span className="text-sm tabular-nums">
                {formatWorkedMinutes(row.original.worked_minutes)}
            </span>
        ),
        meta: { displayName: t("reporting.fields.worked") },
    },
];
