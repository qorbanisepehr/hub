import { CAPABILITIES } from "../constants";
import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import { SectionHeading } from "./section-heading";

/**
 * The "at a glance" grid: the subsystems riding on the three pillars —
 * deliberately quieter than the pillars section, as befits sub-features.
 */
export function CapabilitiesGrid() {
    return (
        <section
            aria-labelledby="capabilities-title"
            className="border-b bg-dot-grid"
        >
            <div className="mx-auto max-w-6xl px-6 py-20 md:py-24">
                <SectionHeading
                    overline="AT A GLANCE"
                    tag="یک نگاه"
                    title="همهٔ ابزارها، روی همان ستون‌ها."
                    id="capabilities-title"
                    lead="پروندهٔ پرسنلی، مدارک، چارت سازمانی، برندینگ و… — این امکانات زیرسیستم‌های همان سه ستون‌اند و همه روی دادهٔ یکپارچهٔ هاب کار می‌کنند."
                />

                <RevealGroup
                    stagger={0.05}
                    className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
                >
                    {CAPABILITIES.map((capability) => (
                        <RevealItem
                            key={capability.title}
                            className="group rounded-xl border bg-card p-4 transition-colors hover:border-brand/40"
                        >
                            <div className="flex size-10 items-center justify-center rounded-lg bg-brand/10 text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                                <capability.icon
                                    className="size-5"
                                    aria-hidden
                                />
                            </div>
                            <p className="mt-3 text-sm font-medium">
                                {capability.title}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                {capability.desc}
                            </p>
                        </RevealItem>
                    ))}
                </RevealGroup>
            </div>
        </section>
    );
}
