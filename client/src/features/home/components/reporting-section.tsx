import { cn } from "@/lib/utils";

import {
    ATTENDANCE_ROWS,
    INBOX_ROWS,
    REPORTING_POINTS,
    type AttendanceRow,
    type InboxRow,
} from "../constants";
import { MockupShell } from "./mockup-shell";
import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import { SectionHeading } from "./section-heading";
import { SectionPoints } from "./section-points";

const ATTENDANCE_STATUS_STYLES: Record<AttendanceRow["status"], string> = {
    "کامل": "bg-success/10 text-success",
    "تأخیر": "bg-warning/10 text-warning",
    "غیبت": "bg-destructive/10 text-destructive",
};

const INBOX_ACTION_STYLES: Record<InboxRow["action"], string> = {
    "جهت اقدام": "bg-brand/10 text-brand",
    "جهت امضا": "bg-info/10 text-info",
    "جهت اطلاع": "bg-muted text-muted-foreground",
};

const INBOX_STATUS_STYLES: Record<InboxRow["status"], string> = {
    "دیده نشده": "bg-brand/10 text-brand",
    "دیده شده": "bg-muted text-muted-foreground",
    "انجام شده": "bg-success/10 text-success",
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
                {row.status}
            </span>
        </div>
    );
}

/** One cartable row of the mock unified inbox (sample data). */
function InboxMockRow({ row }: { row: InboxRow }) {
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
                    {row.action}
                </span>
                <span
                    className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-medium",
                        INBOX_STATUS_STYLES[row.status],
                    )}
                >
                    {row.status}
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
                    tag="گزارش‌ها"
                    title="از داده تا تصمیم."
                    id="reporting-title"
                    lead="حضور و غیاب از سیستم‌های سازمان همگام می‌شود و کارتابل یکپارچه، نامه‌ها و اقدام‌های همهٔ منابع را در یک فهرست می‌آورد — بدون جابه‌جایی بین نرم‌افزارها."
                />

                <RevealGroup className="mt-14 grid gap-6 lg:grid-cols-2" stagger={0.1}>
                    <RevealItem>
                        <MockupShell
                            title="گزارش حضور و غیاب"
                            action={
                                <span className="rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
                                    همگام‌شده
                                </span>
                            }
                        >
                            <div className="mb-3 flex flex-wrap gap-2">
                                <span className="rounded-full border bg-background px-3 py-1 text-xs text-muted-foreground">
                                    ۷ روز اخیر
                                </span>
                                <span className="rounded-full border bg-background px-3 py-1 text-xs text-muted-foreground">
                                    همهٔ واحدها
                                </span>
                            </div>
                            <div className="space-y-1">
                                <div className="grid grid-cols-[1.5fr_1fr_0.7fr_0.7fr_0.9fr] gap-2 px-3 pb-1 text-[11px] font-medium text-muted-foreground">
                                    <span>کارمند</span>
                                    <span>تاریخ</span>
                                    <span>ورود</span>
                                    <span>خروج</span>
                                    <span className="justify-self-end">
                                        وضعیت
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
                            title="کارتابل یکپارچه"
                            action={
                                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                    ۱۲ مورد
                                </span>
                            }
                        >
                            <div className="space-y-2">
                                {INBOX_ROWS.map((row) => (
                                    <InboxMockRow key={row.title} row={row} />
                                ))}
                                <p className="pt-1 text-center text-xs text-muted-foreground">
                                    از اتوماسیون اداری، راهکاران و بیزاجی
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
