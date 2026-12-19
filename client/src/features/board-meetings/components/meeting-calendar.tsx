import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import IconCalendar from "@tabler/icons-react/icons/IconCalendar";
import IconCalendarMonth from "@tabler/icons-react/icons/IconCalendarMonth";

import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ViewModeSwitcher, type DataTableViewOption } from "@/components/data-table/view-mode-switcher";
import {
    JALALI_MONTHS,
    JALALI_WEEKDAYS,
    buildJalaliMonthWeeks,
    formatJalaliYear,
    shiftJalaliMonth,
    todayIso,
    todayJalaliMonth,
    type JalaliMonth,
} from "@/lib/jalali";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

import type { BoardMeetingDto } from "../types";
import { toPersianDigits } from "@/lib/jalali";
import {
    CalendarNav,
    YEARS_PER_PAGE,
    decadeYearsOf,
    type CalendarPicker,
    type CalendarSpan,
} from "./calendar-nav";
import { YearMonthGrid } from "./year-month-grid";

export type { CalendarSpan } from "./calendar-nav";

/** How far back the year dropdown reaches from today, so old registries stay reachable. */
const YEAR_LOOKBACK = 20;
/** How far forward the year dropdown reaches from today. */
const YEAR_LOOKAHEAD = 3;

const SPAN_VIEWS: DataTableViewOption[] = [
    { mode: "month", label: t("boardMeetings.calendar.monthView"), icon: IconCalendarMonth },
    { mode: "year", label: t("boardMeetings.calendar.yearView"), icon: IconCalendar },
];

type MeetingCalendarProps = {
    month: JalaliMonth;
    onMonthChange: (month: JalaliMonth) => void;
    /** The month's day grid, or the whole year's months. */
    span: CalendarSpan;
    onSpanChange: (span: CalendarSpan) => void;
    /** Meetings the page has already scoped to the active span. */
    meetings: BoardMeetingDto[];
};
/**
 * The «تقویم» view of the board-meeting registry.
 *
 * Two orthogonal controls, deliberately not wired to each other:
 * - **`span`** is the *rendering*: «ماه» is the day grid, «سال» is every month
 *   of the year at a glance (the TCK layout). Switched by the «ماه | سال»
 *   control, which lives in the toolbar-topping header.
 * - **`picker`** is the *selector*: clicking the title opens the months of the
 *   shown year, and the year label there opens a page of years. Choosing, in
 *   either, lands on the month grid. This is the second way to pick a year and
 *   a month, beside the two `Select` dropdowns — both are always on screen so
 *   one can be kept and the other dropped later.
 *
 * Opening the picker never moves `span`; that was the bug that made the title
 * look like it switched the whole view to the year.
 *
 * The day/week layout comes from `@internationalized/date`'s Persian calendar
 * (`lib/jalali`), so month length and first weekday are never hand-rolled.
 */
export function MeetingCalendar({
    month,
    onMonthChange,
    span,
    onSpanChange,
    meetings,
}: MeetingCalendarProps) {
    const [picker, setPicker] = useState<CalendarPicker | null>(null);

    const weeks = useMemo(() => buildJalaliMonthWeeks(month), [month]);
    const today = useMemo(() => todayIso(), []);
    const todayMonth = useMemo(() => todayJalaliMonth(), []);

    // A flat cell list with a stable key per cell: the day's Gregorian date
    // when there is one, a positional key for the blank padding cells.
    const cells = useMemo(
        () =>
            weeks.flatMap((week, weekIndex) =>
                week.map((day, dayIndex) => ({
                    day,
                    key: day ? day.gregorian : `blank-${weekIndex}-${dayIndex}`,
                })),
            ),
        [weeks],
    );

    const meetingsByDate = useMemo(() => {
        const byDate = new Map<string, BoardMeetingDto[]>();
        for (const meeting of meetings) {
            if (!meeting.held_on) {
                continue;
            }
            const day = byDate.get(meeting.held_on) ?? [];
            day.push(meeting);
            byDate.set(meeting.held_on, day);
        }
        return byDate;
    }, [meetings]);

    // The dropdown reaches a window around today, widened so the month in view
    // (however far the user browsed) always has its own year in the list.
    const yearOptions = useMemo(() => {
        const min = Math.min(todayMonth.year - YEAR_LOOKBACK, month.year);
        const max = Math.max(todayMonth.year + YEAR_LOOKAHEAD, month.year);
        const years: number[] = [];
        for (let year = min; year <= max; year += 1) {
            years.push(year);
        }
        return years;
    }, [month.year, todayMonth.year]);

    const decadeYears = decadeYearsOf(month.year);

    /**
     * The one place «قبل»/«بعد» are defined, so an arrow can only ever step the
     * unit of the level it sits on: a day grid moves a month, the year view and
     * the month picker move a year, the year picker moves a page of years.
     */
    const step = (direction: -1 | 1) => {
        if (picker === "years") {
            onMonthChange({
                ...month,
                year: month.year + direction * YEARS_PER_PAGE,
            });
            return;
        }

        if (picker === "months" || span === "year") {
            onMonthChange({ ...month, year: month.year + direction });
            return;
        }

        onMonthChange(shiftJalaliMonth(month, direction));
    };

    /** A chosen month is the end of the pick: show it as a day grid. */
    const chooseMonth = (next: JalaliMonth) => {
        onMonthChange(next);
        onSpanChange("month");
        setPicker(null);
    };

    /**
     * A chosen year is the whole answer in the year view (which already shows
     * its months); from the month grid or the month picker it still needs a
     * month, so the picker stays open a step.
     */
    const chooseYear = (year: number) => {
        onMonthChange({ ...month, year });
        setPicker(span === "year" ? null : "months");
    };

    /** The title drills out one level, without touching which view is shown. */
    const openPicker = () => setPicker(span === "month" ? "months" : "years");

    const monthSelect = (
        <Select
            value={String(month.month)}
            onValueChange={(value: string | null) => {
                if (value) {
                    chooseMonth({ ...month, month: Number(value) });
                }
            }}
            itemToStringLabel={(value) =>
                value ? JALALI_MONTHS[Number(value as string) - 1] : ""
            }
        >
            <SelectTrigger size="sm" className="w-28" aria-label={t("boardMeetings.calendar.month")}>
                <SelectValue placeholder={JALALI_MONTHS[month.month - 1]} />
            </SelectTrigger>
            <SelectContent>
                {JALALI_MONTHS.map((name, index) => (
                    <SelectItem key={name} value={String(index + 1)}>
                        {name}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );

    const yearSelect = (
        <Select
            value={String(month.year)}
            onValueChange={(value: string | null) => {
                if (value) {
                    onMonthChange({ ...month, year: Number(value) });
                    setPicker(null);
                }
            }}
            itemToStringLabel={(value) =>
                value ? formatJalaliYear(Number(value as string)) : ""
            }
        >
            <SelectTrigger size="sm" className="w-24" aria-label={t("boardMeetings.calendar.year")}>
                <SelectValue placeholder={formatJalaliYear(month.year)} />
            </SelectTrigger>
            <SelectContent>
                {yearOptions.map((year) => (
                    <SelectItem key={year} value={String(year)}>
                        {formatJalaliYear(year)}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );

    const navigation = (
        <CalendarNav
            month={month}
            span={span}
            picker={picker}
            onStep={step}
            onShowYears={() => setPicker("years")}
            onOpenPicker={openPicker}
        />
    );

    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">{navigation}</div>

                <div className="flex flex-wrap items-center gap-1.5">
                    {picker !== null && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPicker(null)}
                        >
                            {t("common.back")}
                        </Button>
                    )}
                    {monthSelect}
                    {yearSelect}
                    <ViewModeSwitcher
                        views={SPAN_VIEWS}
                        value={span}
                        onChange={(mode) => {
                            onSpanChange(mode as CalendarSpan);
                            setPicker(null);
                        }}
                    />
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            onMonthChange(todayJalaliMonth());
                            onSpanChange("month");
                            setPicker(null);
                        }}
                    >
                        {t("boardMeetings.calendar.currentMonth")}
                    </Button>
                </div>
            </div>

            {picker === "years" ? (
                <div className="grid grid-cols-3 gap-1.5 rounded-lg border p-2 sm:grid-cols-4">
                    {decadeYears.map((year) => {
                        const isSelected = year === month.year;
                        const isCurrent = year === todayMonth.year;

                        return (
                            <Button
                                key={year}
                                variant={isSelected ? "default" : "ghost"}
                                size="sm"
                                className={cn(
                                    "h-9",
                                    !isSelected &&
                                        isCurrent &&
                                        "border border-primary/40",
                                )}
                                onClick={() => chooseYear(year)}
                            >
                                {formatJalaliYear(year)}
                            </Button>
                        );
                    })}
                </div>
            ) : picker === "months" ? (
                <div className="grid grid-cols-3 gap-1.5 rounded-lg border p-2 sm:grid-cols-4">
                    {JALALI_MONTHS.map((name, index) => {
                        const monthNumber = index + 1;
                        const isSelected = monthNumber === month.month;
                        const isCurrent =
                            todayMonth.year === month.year &&
                            todayMonth.month === monthNumber;

                        return (
                            <Button
                                key={name}
                                variant={isSelected ? "default" : "ghost"}
                                size="sm"
                                className={cn(
                                    "h-9",
                                    !isSelected &&
                                        isCurrent &&
                                        "border border-primary/40",
                                )}
                                onClick={() =>
                                    chooseMonth({
                                        ...month,
                                        month: monthNumber,
                                    })
                                }
                            >
                                {name}
                            </Button>
                        );
                    })}
                </div>
            ) : span === "month" ? (
                <div className="overflow-hidden rounded-lg border">
                    <div className="grid grid-cols-7 border-b bg-muted/40">
                        {JALALI_WEEKDAYS.map((weekday) => (
                            <div
                                key={weekday}
                                className="px-2 py-2 text-center text-xs font-medium text-muted-foreground"
                            >
                                {weekday}
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-7">
                        {cells.map(({ day, key }) => (
                            <div
                                key={key}
                                className={cn(
                                    "min-h-24 border-e border-b p-1.5",
                                    "[&:nth-child(7n)]:border-e-0",
                                    "[&:nth-last-child(-n+7)]:border-b-0",
                                    !day && "bg-muted/20",
                                )}
                            >
                                {day && (
                                    <>
                                        <div
                                            className={cn(
                                                "mb-1 text-xs",
                                                day.gregorian === today
                                                    ? "font-bold text-primary"
                                                    : "text-muted-foreground",
                                            )}
                                        >
                                            {day.day.toLocaleString("fa-IR")}
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            {(
                                                meetingsByDate.get(
                                                    day.gregorian,
                                                ) ?? []
                                            ).map((meeting) => (
                                                <Link
                                                    key={meeting.id}
                                                    to="/board-meetings/$meetingId"
                                                    params={{
                                                        meetingId: String(
                                                            meeting.id,
                                                        ),
                                                    }}
                                                    title={toPersianDigits(
                                                        meeting.registry_label,
                                                    )}
                                                    className="truncate rounded-md bg-primary/10 px-1.5 py-1 text-xs text-primary transition-colors hover:bg-primary/20"
                                                >
                                                    {toPersianDigits(
                                                        meeting.registry_label,
                                                    )}
                                                </Link>
                                            ))}
                                        </div>
                                    </>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <YearMonthGrid
                    month={month}
                    meetingsByDate={meetingsByDate}
                    today={today}
                    onOpenMonth={chooseMonth}
                />
            )}

            {picker === null && meetings.length === 0 && (
                <p className="text-center text-xs text-muted-foreground">
                    {span === "month"
                        ? t("boardMeetings.calendar.emptyMonth")
                        : t("boardMeetings.calendar.emptyYear")}
                </p>
            )}
        </div>
    );
}
