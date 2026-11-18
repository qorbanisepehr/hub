import { cn } from "@/lib/utils";

import { JOURNEY_STEPS } from "../constants";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";

/**
 * The candidate→employee journey as a compact seven-step strip after the
 * flowchart — the system-level flow above zooms into one person's story,
 * and the strip stays the bridge into the per-capability sections.
 */
export function JourneyStrip() {
    return (
        <section
            aria-labelledby="journey-title"
            className="border-b bg-background"
        >
            <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
                <Reveal className="text-center">
                    <p
                        dir="ltr"
                        className="font-mono text-xs font-medium tracking-[0.3em] text-brand"
                    >
                        THE JOURNEY
                    </p>
                    <h2
                        id="journey-title"
                        className="mt-3 font-heading text-2xl font-bold md:text-3xl"
                    >
                        ساخت تدریجی پروندهٔ یک فرد
                    </h2>
                    <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
                        از اولین تماس تا پروندهٔ کامل — داده‌ها مرحله‌به‌مرحله
                        و بدون اصطکاک جمع می‌شوند.
                    </p>
                </Reveal>

                <div className="relative mt-12">
                    <div
                        className="absolute top-4 right-[8%] left-[8%] hidden h-px bg-border lg:block"
                        aria-hidden
                    />
                    <RevealGroup
                        stagger={0.06}
                        className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-7"
                    >
                        {JOURNEY_STEPS.map((step, index) => (
                            <RevealItem
                                key={step.no}
                                className={cn(
                                    "flex flex-col items-center text-center",
                                    // 7 steps do not fill the 2/3-column rows on
                                    // small screens — the last one takes the
                                    // full row instead of floating alone.
                                    index === JOURNEY_STEPS.length - 1 &&
                                        "col-span-2 sm:col-span-3 lg:col-span-1",
                                )}
                            >
                                <div className="relative z-10 flex size-8 items-center justify-center rounded-full border bg-background text-xs font-bold text-brand">
                                    {step.no}
                                </div>
                                <step.icon
                                    className="mt-3 size-6 text-foreground/70"
                                    aria-hidden
                                />
                                <p className="mt-2 text-sm font-medium">
                                    {step.title}
                                </p>
                                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                    {step.caption}
                                </p>
                            </RevealItem>
                        ))}
                    </RevealGroup>
                </div>
            </div>
        </section>
    );
}
