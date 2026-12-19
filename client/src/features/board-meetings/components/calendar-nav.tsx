import type { ReactNode } from "react";
import IconChevronDown from "@tabler/icons-react/icons/IconChevronDown";
import IconChevronLeft from "@tabler/icons-react/icons/IconChevronLeft";
import IconChevronRight from "@tabler/icons-react/icons/IconChevronRight";

import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import {
    formatJalaliYear,
    jalaliMonthLabel,
    type JalaliMonth,
} from "@/lib/jalali";

/** Which rendering the calendar shows: one month's days, or the whole year. */
export type CalendarSpan = "month" | "year";

/**
 * The drill-down selector the title opens: the months of the shown year, or a
 * page of years. It is a *selector*, not a rendering — opening it never
 * changes `span`, so «ماه | سال» stays exactly where the reader put it.
 */
export type CalendarPicker = "months" | "years";

/** Years per year-picker page — a dozen fills a 3/4-column grid neatly. */
export const YEARS_PER_PAGE = 12;

/**
 * The years one page of the year picker covers, oldest first. Both the picker
 * grid and the nav's decade label read off the same page, so they can never
 * disagree about which dozen is showing.
 */
export function decadeYearsOf(year: number): number[] {
    const start = year - ((year - 1) % YEARS_PER_PAGE);
    return Array.from(
        { length: YEARS_PER_PAGE },
        (_, index) => start + index,
    );
}

function NavButton({
    label,
    onClick,
    children,
}: {
    label: string;
    onClick: () => void;
    children: ReactNode;
}) {
    return (
        <Button
            variant="outline"
            size="icon-sm"
            title={label}
            aria-label={label}
            onClick={onClick}
        >
            {children}
        </Button>
    );
}

/**
 * The left half of the header: the chevrons and the title. Its shape — and
 * therefore what the arrows mean — follows whichever level is on top.
 */
export function CalendarNav({
    month,
    span,
    picker,
    onStep,
    onShowYears,
    onOpenPicker,
}: {
    month: JalaliMonth;
    span: CalendarSpan;
    picker: CalendarPicker | null;
    /**
     * The one place «قبل»/«بعد» are defined, so an arrow can only ever step
     * the unit of the level it sits on: a day grid moves a month, the year
     * view and the month picker move a year, the year picker moves a page of
     * years.
     */
    onStep: (direction: -1 | 1) => void;
    /** Open the page of years (the month picker's year label). */
    onShowYears: () => void;
    /** The title's drill-down: one level out, without touching the view. */
    onOpenPicker: () => void;
}) {
    const decade = decadeYearsOf(month.year);
    const decadeLabel = `${formatJalaliYear(decade[0])} – ${formatJalaliYear(
        decade[0] + YEARS_PER_PAGE - 1,
    )}`;

    return picker === "years" ? (
            <>
                <NavButton label={t("boardMeetings.calendar.prevDozenYears")} onClick={() => onStep(-1)}>
                    <IconChevronRight className="size-4" />
                </NavButton>
                <span className="min-w-28 text-center text-sm font-medium">
                    {decadeLabel}
                </span>
                <NavButton label={t("boardMeetings.calendar.nextDozenYears")} onClick={() => onStep(1)}>
                    <IconChevronLeft className="size-4" />
                </NavButton>
            </>
        ) : picker === "months" ? (
            <>
                <NavButton label={t("boardMeetings.calendar.prevYear")} onClick={() => onStep(-1)}>
                    <IconChevronRight className="size-4" />
                </NavButton>
                <Button
                    variant="outline"
                    size="sm"
                    className="min-w-28 justify-center gap-1"
                    onClick={onShowYears}
                >
                    {formatJalaliYear(month.year)}
                    <IconChevronDown className="size-3.5 text-muted-foreground" />
                </Button>
                <NavButton label={t("boardMeetings.calendar.nextYear")} onClick={() => onStep(1)}>
                    <IconChevronLeft className="size-4" />
                </NavButton>
            </>
        ) : (
            <>
                <NavButton
                    label={
                        span === "month"
                            ? t("boardMeetings.calendar.prevMonth")
                            : t("boardMeetings.calendar.prevYear")
                    }
                    onClick={() => onStep(-1)}
                >
                    <IconChevronRight className="size-4" />
                </NavButton>
                <Button
                    variant="outline"
                    size="sm"
                    className="min-w-28 justify-center gap-1"
                    onClick={onOpenPicker}
                >
                    {span === "month"
                        ? jalaliMonthLabel(month)
                        : formatJalaliYear(month.year)}
                    <IconChevronDown className="size-3.5 text-muted-foreground" />
                </Button>
                <NavButton
                    label={
                        span === "month"
                            ? t("boardMeetings.calendar.nextMonth")
                            : t("boardMeetings.calendar.nextYear")
                    }
                    onClick={() => onStep(1)}
                >
                    <IconChevronLeft className="size-4" />
                </NavButton>
            </>
        );
}
