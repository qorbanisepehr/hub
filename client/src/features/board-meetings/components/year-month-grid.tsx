import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import {
    JALALI_MONTHS,
    JALALI_WEEKDAYS_SHORT,
    buildJalaliMonthWeeks,
    toPersianDigits,
    type JalaliMonth,
    type JalaliMonthDay,
} from "@/lib/jalali";
import { cn } from "@/lib/utils";

import type { BoardMeetingDto } from "../types";

type YearMonthProps = {
    name: string;
    year: number;
    monthNumber: number;
    cells: { day: JalaliMonthDay | null; key: string }[];
    meetingsByDate: Map<string, BoardMeetingDto[]>;
    today: string;
    onOpenMonth: (month: JalaliMonth) => void;
};

/**
 * One month of the year view: the TCK layout (centred month banner, single
 * -letter weekdays, meeting days highlighted) in the hub's own tokens. A day
 * with exactly one meeting links straight to it; a day with several opens the
 * month so the chips can be picked apart.
 */
function YearMonth({
    name,
    year,
    monthNumber,
    cells,
    meetingsByDate,
    today,
    onOpenMonth,
}: YearMonthProps) {
    return (
        <div>
            <button
                type="button"
                onClick={() => onOpenMonth({ year, month: monthNumber })}
                className="mb-1 w-full rounded-md bg-primary py-1 text-center text-sm font-bold text-primary-foreground transition-colors hover:bg-accent/70"
            >
                {name}
            </button>

            <div className="grid grid-cols-7">
                {JALALI_WEEKDAYS_SHORT.map((weekday) => (
                    <div
                        key={weekday}
                        className="pb-1 text-center text-[0.7rem] font-semibold text-muted-foreground"
                    >
                        {weekday}
                    </div>
                ))}

                {cells.map(({ day, key }) => {
                    if (!day) {
                        return <div key={key} className="aspect-square" />;
                    }

                    const dayMeetings = meetingsByDate.get(day.gregorian) ?? [];
                    const className = cn(
                        "flex aspect-square items-center justify-center rounded text-xs m-2 lg:m-1",
                        day.gregorian === today && "ring-1 ring-primary",
                        dayMeetings.length > 0
                            ? "bg-primary/10 font-medium text-primary hover:bg-primary/20"
                            : "text-muted-foreground/50",
                    );
                    const label = day.day.toLocaleString("fa-IR");

                    if (dayMeetings.length === 1) {
                        const [meeting] = dayMeetings;

                        return (
                            <Link
                                key={key}
                                to="/board-meetings/$meetingId"
                                params={{ meetingId: String(meeting.id) }}
                                title={toPersianDigits(
                                    meeting.registry_label,
                                )}
                                className={className}
                            >
                                {label}
                            </Link>
                        );
                    }

                    if (dayMeetings.length > 1) {
                        return (
                            <button
                                key={key}
                                type="button"
                                title={dayMeetings
                                    .map((meeting) =>
                                        toPersianDigits(meeting.registry_label),
                                    )
                                    .join("، ")}
                                onClick={() =>
                                    onOpenMonth({ year, month: monthNumber })
                                }
                                className={className}
                            >
                                {label}
                            </button>
                        );
                    }

                    return (
                        <div key={key} className={className}>
                            {label}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

/**
 * The «سال» rendering: all twelve months of the shown year at a glance, each
 * one the TCK mini-grid. The year's own math — twelve month builds, the blank
 * padding keys — travels with the grid that draws it, so the calendar file
 * carries only the month grid and the controls.
 */
export function YearMonthGrid({
    month,
    meetingsByDate,
    today,
    onOpenMonth,
}: {
    month: JalaliMonth;
    meetingsByDate: Map<string, BoardMeetingDto[]>;
    today: string;
    onOpenMonth: (month: JalaliMonth) => void;
}) {
    const yearMonths = useMemo(() => {
        return JALALI_MONTHS.map((name, index) => {
            const monthNumber = index + 1;
            const monthWeeks = buildJalaliMonthWeeks({
                year: month.year,
                month: monthNumber,
            });
            const monthCells = monthWeeks.flatMap((week, weekIndex) =>
                week.map((day, dayIndex) => ({
                    day,
                    key: day
                        ? day.gregorian
                        : `blank-${monthNumber}-${weekIndex}-${dayIndex}`,
                })),
            );

            return { monthNumber, name, cells: monthCells };
        });
    }, [month.year]);

    return (
        <div className="max-h-[70vh] overflow-y-auto rounded-lg border p-3 @container">
            <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6">
                {yearMonths.map(
                    ({ monthNumber, name, cells: monthCells }) => (
                        <YearMonth
                            key={monthNumber}
                            name={name}
                            year={month.year}
                            monthNumber={monthNumber}
                            cells={monthCells}
                            meetingsByDate={meetingsByDate}
                            today={today}
                            onOpenMonth={onOpenMonth}
                        />
                    ),
                )}
            </div>
        </div>
    );
}