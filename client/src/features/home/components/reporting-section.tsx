import { cn } from "@/lib/utils";

import {
    ATTENDANCE_ROWS,
    ATTENDANCE_STATUS_LABELS,
    CARTABLE_ACTION_LABELS,
    CARTABLE_STATUS_LABELS,
    INBOX_ROWS,
    REPORTING_POINTS,
    type AttendanceRow,
    type CartableAction,
    type CartableStatus,
} from "../constants";
import { t } from "@/lib/i18n";
import { MockupShell } from "./mockup-shell";
import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import { SectionHeading } from "./section-heading";
import { SectionPoints } from "./section-points";

const ATTENDANCE_STATUS_STYLES: Record<AttendanceRow["status"], string> = {
    full: "bg-success/10 text-success",
    late: "bg-warning/10 text-warning",
    absent: "bg-destructive/10 text-destructive",
};

const INBOX_ACTION_STYLES: Record<CartableAction, string> = {
    actionRequired: "bg-brand/10 text-brand",
    signature: "bg-info/10 text-info",
    information: "bg-muted text-muted-foreground",
};

const INBOX_STATUS_STYLES: Record<CartableStatus, string> = {
    unseen: "bg-brand/10 text-brand",
    seen: "bg-muted text-muted-foreground",
    done: "bg-success/10 text-success",
};

/** One attendance row of the mock report (sample data). */
function AttendanceMockRow({ row }: { row: AttendanceRow }) {
    return (
        <div className="grid grid-cols-[1.5fr_1fr_0.7fr_0.7fr_0.9fr] items-center gap-2 rounded-md px-3 py-2 text-sm odd:bg-muted/40">
            <span className="truncate">{row.name}</span>
            <span className="text-muted-foreground">{row.date}</span>
            <span dir="ltr" className="text-start">
                {row.in}
            </span>
            <span dir="ltr" className="text-start">
                {row.out}
            </span>
            <span
                className={cn(
                    "justify-self-end rounded-full px-2 py-0.5 text-[11px] font-medium",
                    ATTENDANCE_STATUS_STYLES[row.status],
                )}
            >
                {ATTENDANCE_STATUS_LABELS[row.status]}
            </span>
        </div>
    );
}

/** One cartable row of the mock unified inbox (sample data). */
function InboxMockRow({
    row,
}: {
    row: (typeof INBOX_ROWS)[number];
}) {
    return (
        <div className="flex items-center justify-between gap-3 rounded-md border bg-background px-3 py-2.5">
            <div className="min-w-0">
                <p className="truncate text-sm font-medium">{row.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                    {row.source}
                </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
                <span
                    className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-medium",
                        INBOX_ACTION_STYLES[row.action],
                    )}
                >
                    {CARTABLE_ACTION_LABELS[row.action]}
                </span>
                <span
                    className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-medium",
                        INBOX_STATUS_STYLES[row.status],
                    )}
                >
                    {CARTABLE_STATUS_LABELS[row.status]}
                </span>
            </div>
        </div>
    );
}

export function ReportingSection() {
    return (
        <section
            id="reporting"
            aria-labelledby="reporting-title"
            className="scroll-mt-24 border-b bg-muted/30"
        >
            <div className="mx-auto max-w-6xl px-6 py-20 md:py-24">
                <SectionHeading
                    overline="01 / REPORTING"
                    tag={t("home.reporting.tag")}
                    title={t("home.reporting.title")}
                    id="reporting-title"
                    lead={t("home.reporting.lead")}
                />

                <RevealGroup className="mt-14 grid gap-6 lg:grid-cols-2" stagger={0.1}>
                    <RevealItem>
                        <MockupShell
                            title={t("home.reporting.attendanceTitle")}
                            action={
                                <span className="rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
                                    {t("home.reporting.synced")}
                                </span>
                            }
                        >
                            <div className="mb-3 flex flex-wrap gap-2">
                                <span className="rounded-full border bg-background px-3 py-1 text-xs text-muted-foreground">
                                    {t("home.reporting.last7Days")}
                                </span>
                                <span className="rounded-full border bg-background px-3 py-1 text-xs text-muted-foreground">
                                    {t("home.reporting.allUnits")}
                                </span>
                            </div>
                            <div className="space-y-1">
                                <div className="grid grid-cols-[1.5fr_1fr_0.7fr_0.7fr_0.9fr] gap-2 px-3 pb-1 text-[11px] font-medium text-muted-foreground">
                                    <span>{t("home.reporting.employee")}</span>
                                    <span>{t("home.reporting.date")}</span>
                                    <span>{t("home.reporting.entry")}</span>
                                    <span>{t("home.reporting.exit")}</span>
                                    <span className="justify-self-end">
                                        {t("home.reporting.status")}
                                    </span>
                                </div>
                                {ATTENDANCE_ROWS.map((row) => (
                                    <AttendanceMockRow
                                        key={row.name}
                                        row={row}
                                    />
                                ))}
                            </div>
                        </MockupShell>
                    </RevealItem>

                    <RevealItem>
                        <MockupShell
                            title={t("home.reporting.cartableTitle")}
                            action={
                                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                    {t("home.reporting.itemCount", { n: "۱۲" })}
                                </span>
                            }
                        >
                            <div className="space-y-2">
                                {INBOX_ROWS.map((row) => (
                                    <InboxMockRow key={row.title} row={row} />
                                ))}
                                <p className="pt-1 text-center text-xs text-muted-foreground">
                                    {t("home.reporting.fromSources")}
                                </p>
                            </div>
                        </MockupShell>
                    </RevealItem>
                </RevealGroup>

                <SectionPoints points={REPORTING_POINTS} />
            </div>
        </section>
    );
}
