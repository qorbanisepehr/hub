import { useEffect, useState } from "react";
import { IconListCheck, IconRobot } from "@tabler/icons-react";

import {
    Alert,
    AlertDescription,
    AlertTitle,
} from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import type { RunProgressDetail } from "@/features/realtime/types";
import type { TagMergeFocus } from "../types";

const STRATEGY_LABEL: Record<TagMergeFocus["strategy"], string> = {
    conservative: "محافظه‌کارانه",
    balanced: "متعادل",
    aggressive: "پرخاشگرانه",
};

/**
 * The wait, where the result will appear.
 *
 * A spinner inside the button says only that the press was accepted. A big
 * vocabulary is read in segments and then reconciled, so the worker reports
 * each call: this turns those into "بخش ۲ از ۴" and a progress bar instead of a
 * minute of nothing. With no step reported yet (a small vocabulary is one
 * call) it falls back to elapsed time, which is honest rather than invented.
 *
 * Leaving the page is safe throughout: the run is on a worker and the dialog
 * opens by itself when it lands.
 */
export function TagMergePendingAlert({
    focus,
    step = null,
}: {
    focus?: TagMergeFocus | null;
    step?: RunProgressDetail | null;
}) {
    const [startedAt] = useState(() => Date.now());
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000);

        return () => clearInterval(timer);
    }, []);

    const seconds = Math.max(0, Math.round((now - startedAt) / 1000));
    const segmenting = step !== null && step.total > 1;
    const percent =
        segmenting && step.step === "segment"
            ? Math.min(100, Math.round((step.index / step.total) * 100))
            : segmenting
              ? 100
              : null;

    return (
        <Alert variant="default" className="me-auto w-full sm:w-auto">
            <IconRobot />

            <AlertTitle className="flex items-center gap-2">
                <Spinner className="size-3" />
                {segmenting
                    ? step.step === "reconcile"
                        ? "جمع‌بندی گروه‌های هم‌معنا"
                        : `خواندن واژه‌نامه — بخش ${toFa(step.index)} از ${toFa(step.total)}`
                    : "در حال بررسی واژه‌نامه"}
            </AlertTitle>

            <AlertDescription className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                    {focus?.term
                        ? `برچسب‌های مرتبط با «${focus.term}» با رویکرد ${STRATEGY_LABEL[focus.strategy]} بررسی می‌شوند`
                        : `کل واژه‌نامه با رویکرد ${focus ? STRATEGY_LABEL[focus.strategy] : "متعادل"} بررسی می‌شود`}
                    ؛ پیشنهاد که آماده شد، همین‌جا باز می‌شود.
                </span>
                {segmenting && step.step === "segment" && step.items > 0 && (
                    <span className="inline-flex items-center gap-1">
                        <IconListCheck className="size-3.5" />
                        {toFa(step.items)} برچسب در این بخش
                    </span>
                )}
                <span
                    dir="ltr"
                    className="text-muted-foreground font-mono text-xs tabular-nums"
                >
                    {formatElapsed(seconds)}
                </span>
                {percent !== null && (
                    <span
                        className="bg-muted block h-1 w-full overflow-hidden rounded-full sm:w-40"
                        role="progressbar"
                        aria-valuenow={percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label="پیشرفت بررسی واژه‌نامه"
                    >
                        <span
                            className="bg-primary block h-full rounded-full transition-[width] duration-500"
                            style={{ width: `${percent}%` }}
                        />
                    </span>
                )}
            </AlertDescription>
        </Alert>
    );
}

/** `M:SS` — a vocabulary pass is measured in minutes, not hours. */
function formatElapsed(totalSeconds: number): string {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function toFa(value: number): string {
    return value.toLocaleString("fa-IR");
}
