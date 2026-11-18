import { Fragment } from "react";

import {
    IconChevronDown,
    IconChevronLeft,
    IconRepeat,
} from "@tabler/icons-react";
import { m, useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";

import { FLOW_NOTE, FLOW_STAGES } from "../constants";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import { SectionHeading } from "./section-heading";

/** Seconds between consecutive stage cards — mirrors RevealGroup's stagger. */
const STAGGER = 0.12;

/**
 * The arrow between two stages. On xl+ the flow runs right-to-left (the
 * page direction), so the line draws from the right edge toward the
 * chevron on the left; below xl the stages stack vertically and the line
 * draws downward. Reduced-motion users get a static line.
 */
function FlowConnector({ delay }: { delay: number }) {
    const prefersReducedMotion = useReducedMotion();

    return (
        <Fragment>
            {/* Vertical connector (stacked layout below xl). */}
            <div
                className="flex h-9 flex-col items-center justify-center xl:hidden"
                aria-hidden
            >
                {prefersReducedMotion ? (
                    <span className="h-5 w-px bg-brand/40" />
                ) : (
                    <m.span
                        className="h-5 w-px origin-top bg-brand/40"
                        initial={{ scaleY: 0 }}
                        whileInView={{ scaleY: 1 }}
                        viewport={{ once: true, amount: 0.9 }}
                        transition={{ duration: 0.4, delay }}
                    />
                )}
                <IconChevronDown
                    className="size-4 shrink-0 text-brand/70"
                    aria-hidden
                />
            </div>

            {/* Horizontal connector (xl and up). */}
            <div
                className="hidden w-10 shrink-0 items-center xl:flex"
                aria-hidden
            >
                {prefersReducedMotion ? (
                    <span className="h-0.5 flex-1 bg-brand/40" />
                ) : (
                    <m.span
                        className="h-0.5 flex-1 origin-right bg-brand/40"
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true, amount: 0.9 }}
                        transition={{ duration: 0.4, delay }}
                    />
                )}
                <IconChevronLeft
                    className="size-4 shrink-0 text-brand/70"
                    aria-hidden
                />
            </div>
        </Fragment>
    );
}

/**
 * The data flowchart: the organization's existing software on the right,
 * the three core stages (the pillars, highlighted) in the middle, and the
 * decision on the left — one continuous RTL flow from input to outcome.
 */
export function FlowchartSection() {
    return (
        <section
            id="flow"
            aria-labelledby="flow-title"
            className="scroll-mt-24 border-b bg-muted/30"
        >
            <div className="mx-auto max-w-6xl px-6 py-20 md:py-24">
                <SectionHeading
                    overline="HOW IT FLOWS"
                    tag="فلوچارت"
                    title="از سیستم‌های موجود، تا تصمیم نهایی."
                    id="flow-title"
                    lead="داده از نرم‌افزارهای سازمان وارد هاب می‌شود، در کارتابل یکپارچه به اقدام می‌رسد و لایهٔ هوشمندسازی از آن تصمیم می‌سازد — یک جریان پیوسته، بدون ورود دوبارهٔ اطلاعات."
                />

                <RevealGroup className="mt-14" stagger={STAGGER}>
                    <div className="flex flex-col items-stretch xl:flex-row xl:items-center">
                        {FLOW_STAGES.map((stage, index) => (
                            <Fragment key={stage.title}>
                                {index > 0 && (
                                    <FlowConnector
                                        delay={index * STAGGER + 0.1}
                                    />
                                )}
                                <RevealItem
                                    className={cn(
                                        "relative flex-1 rounded-xl border p-4 xl:p-5",
                                        stage.kind === "core"
                                            ? "border-brand/50 bg-card shadow-sm ring-1 ring-brand/20"
                                            : "bg-card/60",
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "absolute top-4 end-4 rounded-full px-2 py-0.5 text-[10px] font-medium",
                                            stage.kind === "core"
                                                ? "bg-brand/10 text-brand"
                                                : "bg-muted text-muted-foreground",
                                        )}
                                    >
                                        {stage.badge}
                                    </span>
                                    <div
                                        className={cn(
                                            "flex size-10 items-center justify-center rounded-lg",
                                            stage.kind === "core"
                                                ? "bg-brand/10 text-brand"
                                                : "bg-muted text-foreground/70",
                                        )}
                                    >
                                        <stage.icon
                                            className="size-5"
                                            aria-hidden
                                        />
                                    </div>
                                    <p className="mt-3 pe-14 text-sm font-bold">
                                        {stage.title}
                                    </p>
                                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                                        {stage.desc}
                                    </p>
                                </RevealItem>
                            </Fragment>
                        ))}
                    </div>
                </RevealGroup>

                <Reveal className="mx-auto mt-8 flex max-w-xl items-center justify-center gap-2.5 text-center">
                    <IconRepeat
                        className="size-4 shrink-0 text-brand"
                        aria-hidden
                    />
                    <p className="text-xs leading-relaxed text-muted-foreground">
                        {FLOW_NOTE}
                    </p>
                </Reveal>
            </div>
        </section>
    );
}
