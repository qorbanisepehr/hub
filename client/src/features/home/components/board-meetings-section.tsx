import { IconCircleCheck, IconSparkles } from "@tabler/icons-react";

import {
    MEETING_DECISIONS,
    MEETING_POINTS,
    MEETING_STEPS,
    MEETING_SUMMARY_POINTS,
} from "../constants";
import { MockupShell } from "./mockup-shell";
import { Reveal } from "@/components/motion/reveal";
import { SectionHeading } from "./section-heading";
import { SectionPoints } from "./section-points";

export function BoardMeetingsSection() {
    return (
        <section
            id="meetings"
            aria-labelledby="meetings-title"
            className="scroll-mt-24 border-b bg-muted/30"
        >
            <div className="mx-auto max-w-6xl px-6 py-20 md:py-24">
                <SectionHeading
                    overline="03 / BOARD MEETINGS"
                    tag="جلسات هیئت‌مدیره"
                    title="جلسه تمام شد؛ صورت‌جلسه آماده است."
                    id="meetings-title"
                    lead="جلسه‌ها از قالب‌های استاندارد ساخته می‌شوند؛ خلاصهٔ مدیریتی و مصوبات با هوش مصنوعی تولید می‌شود و پس از تأیید، مستقیم روی جلسه اعمال می‌شود."
                />

                <Reveal className="mt-14">
                    <MockupShell
                        title="جلسهٔ هیئت‌مدیره — ۱۴۰۵/۰۸/۲۱"
                        action={
                            <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-medium text-brand">
                                <IconSparkles
                                    className="me-1 inline size-3 align-[-2px]"
                                    aria-hidden
                                />
                                خلاصهٔ هوشمند
                            </span>
                        }
                    >
                        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
                            <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {MEETING_STEPS.map((step, index) => (
                                        <span key={step} className="flex items-center gap-1.5">
                                            <span className="flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-[11px] font-medium text-success">
                                                <IconCircleCheck
                                                    className="size-3"
                                                    aria-hidden
                                                />
                                                {step}
                                            </span>
                                            {index <
                                                MEETING_STEPS.length - 1 && (
                                                <span
                                                    className="text-muted-foreground/50"
                                                    aria-hidden
                                                >
                                                    ←
                                                </span>
                                            )}
                                        </span>
                                    ))}
                                </div>
                                <div className="mt-6 space-y-2.5 text-sm">
                                    <p className="flex justify-between border-b pb-2">
                                        <span className="text-muted-foreground">
                                            جلسه
                                        </span>
                                        <span>هیئت‌مدیره — دور ۱۳</span>
                                    </p>
                                    <p className="flex justify-between border-b pb-2">
                                        <span className="text-muted-foreground">
                                            شرکت‌کنندگان
                                        </span>
                                        <span>۵ نفر</span>
                                    </p>
                                    <p className="flex justify-between border-b pb-2">
                                        <span className="text-muted-foreground">
                                            پیوست‌ها
                                        </span>
                                        <span>۳ سند</span>
                                    </p>
                                    <p className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            وضعیت
                                        </span>
                                        <span className="text-success">
                                            برگزار شد
                                        </span>
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="rounded-xl border bg-background p-4">
                                    <p className="flex items-center gap-2 text-sm font-medium">
                                        <IconSparkles
                                            className="size-4 text-brand"
                                            aria-hidden
                                        />
                                        خلاصهٔ مدیریتی
                                        <span className="text-[11px] font-normal text-muted-foreground">
                                            تولیدشده با هوش مصنوعی
                                        </span>
                                    </p>
                                    <ul className="mt-3 space-y-2">
                                        {MEETING_SUMMARY_POINTS.map(
                                            (point) => (
                                                <li
                                                    key={point}
                                                    className="flex gap-2 text-sm leading-relaxed text-muted-foreground"
                                                >
                                                    <span
                                                        className="mt-2 size-1.5 shrink-0 rounded-full bg-brand"
                                                        aria-hidden
                                                    />
                                                    {point}
                                                </li>
                                            ),
                                        )}
                                    </ul>
                                </div>

                                <div className="rounded-xl border bg-background p-4">
                                    <p className="text-sm font-medium">
                                        تصمیمات و مصوبات
                                    </p>
                                    <ul className="mt-3 space-y-2">
                                        {MEETING_DECISIONS.map((decision) => (
                                            <li
                                                key={decision}
                                                className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2 text-sm"
                                            >
                                                <span>{decision}</span>
                                                <span className="shrink-0 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
                                                    اعمال شد
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </MockupShell>
                </Reveal>

                <SectionPoints points={MEETING_POINTS} />
            </div>
        </section>
    );
}
