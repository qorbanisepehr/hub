import IconPointFilled from "@tabler/icons-react/icons/IconPointFilled";

import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { isEmptyValue, type SummaryValue } from "../../summary-read";
import type { MeetingSuggestionTag } from "../../types";

/** One field's value: a paragraph or a bullet list, and never a blank. */
export function SummaryValueText({
    value,
    isList,
    muted = false,
}: {
    value: SummaryValue;
    isList: boolean;
    muted?: boolean;
}) {
    if (isEmptyValue(value)) {
        return (
            <span className="text-muted-foreground text-xs">
                {t("boardMeetings.decision.nothingRecorded")}
            </span>
        );
    }

    if (isList) {
        return (
            <ul className="flex flex-col gap-1">
                {(value as (string | MeetingSuggestionTag)[]).map(
                    (item, index) => (
                        <li
                            // oxlint-disable-next-line react/no-array-index-key -- list items are model prose with no stable identity
                            key={index}
                            className={cn(
                                "flex items-start gap-1.5 text-sm leading-6",
                                muted && "text-muted-foreground",
                            )}
                        >
                            <IconPointFilled className="text-muted-foreground mt-1 shrink-0" />
                            <span>
                                {typeof item === "string" ? item : item.name}
                            </span>
                        </li>
                    ),
                )}
            </ul>
        );
    }

    return (
        <p
            className={cn(
                "text-sm leading-7",
                muted && "text-muted-foreground",
            )}
        >
            {value as string}
        </p>
    );
}
