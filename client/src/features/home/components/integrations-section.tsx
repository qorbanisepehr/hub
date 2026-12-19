import IconHistory from "@tabler/icons-react/icons/IconHistory";

import {
    INTEGRATION_EVENTS,
    INTEGRATION_POINTS,
    INTEGRATION_SOURCES,
} from "../constants";
import { t } from "@/lib/i18n";
import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import { SectionHeading } from "./section-heading";
import { SectionPoints } from "./section-points";

export function IntegrationsSection() {
    return (
        <section
            id="integrations"
            aria-labelledby="integrations-title"
            className="scroll-mt-24 border-b bg-muted/30"
        >
            <div className="mx-auto max-w-6xl px-6 py-20 md:py-24">
                <SectionHeading
                    overline="05 / INTEGRATIONS"
                    tag={t("home.integrations.tag")}
                    title={t("home.integrations.title")}
                    id="integrations-title"
                    lead={t("home.integrations.lead")}
                />

                <RevealGroup
                    stagger={0.08}
                    className="mt-14 grid gap-6 lg:grid-cols-[2fr_1fr]"
                >
                    <div className="grid gap-4 sm:grid-cols-3">
                        {INTEGRATION_SOURCES.map((source) => (
                            <RevealItem
                                key={source.name}
                                className="flex flex-col rounded-xl border bg-card p-5"
                            >
                                <div className="flex items-center justify-between">
                                    <source.icon
                                        className="size-7 text-brand"
                                        aria-hidden
                                    />
                                    <span className="rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
                                        {t("home.integrations.connected")}
                                    </span>
                                </div>
                                <p className="mt-4 font-medium">
                                    {source.name}
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {source.records}
                                </p>
                                <p className="mt-auto pt-4 text-xs text-muted-foreground">
                                    {t("home.integrations.lastSync", {
                                        time: source.lastSync,
                                    })}
                                </p>
                            </RevealItem>
                        ))}
                    </div>

                    <RevealItem
                        className="rounded-xl border bg-card p-5"
                    >
                        <p className="flex items-center gap-2 text-sm font-medium">
                            <IconHistory
                                className="size-4 text-brand"
                                aria-hidden
                            />
                            {t("home.integrations.recentEvents")}
                        </p>
                        <ul className="mt-4 space-y-3">
                            {INTEGRATION_EVENTS.map((event) => (
                                <li
                                    key={event}
                                    className="flex gap-2 text-xs leading-relaxed text-muted-foreground"
                                >
                                    <span
                                        className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand"
                                        aria-hidden
                                    />
                                    {event}
                                </li>
                            ))}
                        </ul>
                        <p className="mt-5 border-t pt-4 text-xs leading-relaxed text-muted-foreground">
                            {t("home.integrations.monitorNote")}
                        </p>
                    </RevealItem>
                </RevealGroup>

                <SectionPoints points={INTEGRATION_POINTS} />
            </div>
        </section>
    );
}
