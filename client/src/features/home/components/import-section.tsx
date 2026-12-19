import IconCircleCheck from "@tabler/icons-react/icons/IconCircleCheck";

import {
    IMPORT_LOG,
    IMPORT_LOG_RUNNING,
    IMPORT_POINTS,
    IMPORT_STATS,
} from "../constants";
import { t } from "@/lib/i18n";
import { MockupShell } from "./mockup-shell";
import { Reveal } from "@/components/motion/reveal";
import { SectionHeading } from "./section-heading";
import { SectionPoints } from "./section-points";

/** One stat box of the import plan (sample data). */
function ImportStatBox({ label, value, tone }: { label: string; value: string; tone?: "success" | "destructive" }) {
    return (
        <div className="rounded-xl border bg-background p-4 text-center">
            <p
                className={
                    tone === "success"
                        ? "text-2xl font-bold text-success"
                        : tone === "destructive"
                          ? "text-2xl font-bold text-destructive"
                          : "text-2xl font-bold"
                }
            >
                {value}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{label}</p>
        </div>
    );
}

export function ImportSection() {
    return (
        <section
            id="imports"
            aria-labelledby="imports-title"
            className="scroll-mt-24 border-b bg-background"
        >
            <div className="mx-auto max-w-6xl px-6 py-20 md:py-24">
                <SectionHeading
                    overline="04 / BULK IMPORT"
                    tag={t("home.imports.tag")}
                    title={t("home.imports.title")}
                    id="imports-title"
                    lead={t("home.imports.lead")}
                />

                <Reveal className="mt-14">
                    <MockupShell
                        title={t("home.imports.mockTitle")}
                        action={
                            <span className="flex items-center gap-1.5 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
                                <span className="relative flex size-1.5">
                                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
                                    <span className="relative inline-flex size-1.5 rounded-full bg-success" />
                                </span>
                                {t("home.imports.live")}
                            </span>
                        }
                    >
                        <div className="grid gap-3 sm:grid-cols-3">
                            <ImportStatBox
                                label={t("home.imports.statTotal")}
                                value={IMPORT_STATS.total}
                            />
                            <ImportStatBox
                                label={t("home.imports.statImportable")}
                                value={IMPORT_STATS.importable}
                                tone="success"
                            />
                            <ImportStatBox
                                label={t("home.imports.statRejected")}
                                value={IMPORT_STATS.rejected}
                                tone="destructive"
                            />
                        </div>

                        <div className="mt-5 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-medium">
                                    {t("home.imports.imported", {
                                        n: IMPORT_STATS.done,
                                    })}
                                </span>
                                <span className="text-muted-foreground">
                                    {IMPORT_STATS.percentLabel}
                                </span>
                            </div>
                            <div
                                className="h-2 overflow-hidden rounded-full bg-muted"
                                role="progressbar"
                                aria-valuenow={IMPORT_STATS.percent}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-label={t("home.imports.progressAria")}
                            >
                                <div
                                    className="h-full rounded-full bg-brand transition-[width] duration-500"
                                    style={{
                                        width: `${IMPORT_STATS.percent}%`,
                                    }}
                                />
                            </div>
                        </div>

                        <div className="mt-4 space-y-1.5 rounded-lg bg-muted/50 p-3 font-mono text-xs leading-relaxed">
                            {IMPORT_LOG.map((line) => (
                                <p key={line} className="flex gap-2">
                                    <IconCircleCheck
                                        className="mt-0.5 size-3.5 shrink-0 text-success"
                                        aria-hidden
                                    />
                                    <span>{line}</span>
                                </p>
                            ))}
                            <p className="flex gap-2 animate-pulse">
                                <span
                                    className="mt-1 size-3.5 shrink-0 rounded-full border-2 border-muted-foreground/30 border-t-brand"
                                    aria-hidden
                                />
                                <span className="text-muted-foreground">
                                    {t("home.imports.importing", {
                                        file: IMPORT_LOG_RUNNING,
                                    })}
                                </span>
                            </p>
                        </div>
                    </MockupShell>
                </Reveal>

                <SectionPoints points={IMPORT_POINTS} />
            </div>
        </section>
    );
}
