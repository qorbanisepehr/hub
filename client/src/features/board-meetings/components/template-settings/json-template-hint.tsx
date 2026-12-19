import IconInfoCircle from "@tabler/icons-react/icons/IconInfoCircle";

import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

/**
 * The one JSON rule an author cannot guess from a Word-shaped cheat sheet.
 *
 * A template language layered on JSON is not JSON until it is filled: a text
 * placeholder belongs inside a JSON string, while `{{content}}` belongs where
 * an object goes and is deliberately unquoted. Saying that here is cheaper than
 * letting the first export answer with a 422.
 */
export function JsonTemplateHint({ className }: { className?: string }) {
    return (
        <div
            className={cn(
                "flex gap-2 rounded-lg border border-amber-500/25 bg-amber-500/5 p-3 text-xs",
                className,
            )}
        >
            <IconInfoCircle className="mt-0.5 size-4 shrink-0 text-amber-600" />

            <div className="grid gap-1">
                <p className="font-medium text-amber-900 dark:text-amber-200">
                    {t("boardMeetings.templates.jsonHintTitle")}
                </p>
                <p className="text-muted-foreground">
                    <code dir="ltr" className="font-mono">
                        {'"title": "{{title}}"'}
                    </code>{" "}
                    {t("boardMeetings.templates.jsonHintRight")}{" "}
                    <code dir="ltr" className="font-mono">
                        {'"meeting": {{content}}'}
                    </code>{" "}
                    {t("boardMeetings.templates.jsonHintException")}{" "}
                    <code dir="ltr" className="font-mono">
                        {"{{title}}"}
                    </code>{" "}
                    {t("boardMeetings.templates.jsonHintInvalid")}
                </p>
            </div>
        </div>
    );
}
