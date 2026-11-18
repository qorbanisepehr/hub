import { IconArrowLeft } from "@tabler/icons-react";

import { PILLARS } from "../constants";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";

/**
 * The three core pillars — the foundation the whole product stands on —
 * as the boldest panel of the page: a full-bleed brand-secondary section
 * right after the hero. The three numbered cards carry the sub-features
 * (personnel files, reports, meeting summaries, ...) as chips, so the
 * hierarchy reads instantly: pillars first, everything else on top of them.
 *
 * The palette comes from the brand tokens (like the roadmap panel), so a
 * rebranded deployment recolors this section too.
 */
export function PillarsSection() {
    return (
        <section
            id="pillars"
            aria-labelledby="pillars-title"
            className="scroll-mt-24 border-b bg-brand-secondary text-white"
        >
            <div className="relative overflow-hidden">
                <div
                    className="absolute inset-0 bg-brand-glow opacity-60"
                    aria-hidden
                />
                <div className="relative mx-auto max-w-6xl px-6 py-20 md:py-28">
                    <Reveal className="max-w-2xl">
                        <p className="flex items-center gap-3 text-xs font-medium tracking-[0.25em]">
                            <span dir="ltr" className="font-mono text-brand">
                                THE CORE
                            </span>
                            <span
                                className="h-px w-8 bg-brand/40"
                                aria-hidden
                            />
                            <span className="tracking-normal text-white/60">
                                ستون‌های اصلی
                            </span>
                        </p>
                        <h2
                            id="pillars-title"
                            className="mt-4 font-heading text-3xl font-bold leading-tight md:text-4xl"
                        >
                            سه ستون، یک زیرساخت.
                        </h2>
                        <p className="mt-4 text-base leading-relaxed text-white/70">
                            HrHub روی سه ستون بنا شده است. هر امکان دیگر —
                            از پروندهٔ پرسنلی و مدارک تا گزارش‌ها و جلسات —
                            زیرسیستمی روی همین سه ستون است.
                        </p>
                    </Reveal>

                    <RevealGroup
                        className="mt-14 grid gap-6 lg:grid-cols-3"
                        stagger={0.12}
                    >
                        {PILLARS.map((pillar) => (
                            <RevealItem
                                key={pillar.no}
                                className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-6 transition-colors hover:border-brand/50 md:p-8"
                            >
                                {/* Giant ghost numeral — the card's place in
                                    the foundation, cropped at the top. */}
                                <span
                                    className="pointer-events-none absolute -top-6 end-5 font-heading text-8xl font-bold text-white/[0.06] select-none"
                                    aria-hidden
                                >
                                    {pillar.no}
                                </span>

                                <div className="relative flex size-12 items-center justify-center rounded-xl bg-brand/15 text-brand">
                                    <pillar.icon
                                        className="size-6"
                                        aria-hidden
                                    />
                                </div>
                                <h3 className="relative mt-5 font-heading text-2xl font-bold">
                                    {pillar.title}
                                </h3>
                                <p className="relative mt-2 text-sm font-medium text-brand">
                                    {pillar.headline}
                                </p>
                                <p className="relative mt-3 text-sm leading-relaxed text-white/70">
                                    {pillar.desc}
                                </p>

                                {/* The sub-features, deliberately quiet:
                                    small chips under the pillar they ride on. */}
                                <div className="relative mt-auto pt-6">
                                    <p className="text-[11px] font-medium tracking-wide text-white/50">
                                        زیرسیستم‌ها
                                    </p>
                                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                                        {pillar.chips.map((chip) => (
                                            <span
                                                key={chip}
                                                className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-white/80"
                                            >
                                                {chip}
                                            </span>
                                        ))}
                                    </div>
                                    <a
                                        href={pillar.href}
                                        className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-brand transition-colors hover:text-white"
                                    >
                                        {pillar.hrefLabel}
                                        <IconArrowLeft
                                            className="size-3.5"
                                            aria-hidden
                                        />
                                    </a>
                                </div>
                            </RevealItem>
                        ))}
                    </RevealGroup>
                </div>
            </div>
        </section>
    );
}
