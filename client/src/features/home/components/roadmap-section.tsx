import { ROADMAP_ITEMS } from "../constants";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";

/**
 * The closing roadmap panel. Uses `brand-secondary` as a dark canvas — the
 * theme panel pairs it with the primary color, and both glow accents come
 * from the brand tokens, so a rebranded deployment recolors this panel too.
 */
export function RoadmapSection() {
    return (
        <section
            id="roadmap"
            aria-labelledby="roadmap-title"
            className="scroll-mt-24 border-b bg-muted/30"
        >
            <div className="mx-auto max-w-6xl px-6 py-20 md:py-24">
                <div className="relative overflow-hidden rounded-3xl bg-brand-secondary p-8 text-white ring-1 ring-white/10 md:p-14">
                    <div
                        className="absolute inset-0 bg-brand-glow opacity-50"
                        aria-hidden
                    />

                    <div className="relative">
                        <Reveal className="max-w-2xl">
                            <p className="flex items-center gap-3 text-xs font-medium tracking-[0.25em]">
                                <span dir="ltr" className="font-mono text-brand">
                                    06 / ROADMAP
                                </span>
                                <span
                                    className="h-px w-8 bg-brand/40"
                                    aria-hidden
                                />
                                <span className="tracking-normal text-white/60">
                                    مسیر پیش‌رو
                                </span>
                            </p>
                            <h2
                                id="roadmap-title"
                                className="mt-4 font-heading text-3xl font-bold leading-tight md:text-4xl"
                            >
                                یک مرجع برای امروز،
                                <br />
                                زیرساختی برای فردا.
                            </h2>
                            <p className="mt-4 text-base leading-relaxed text-white/70">
                                هوش مصنوعی درجه‌یک، قلب مسیر پیش‌روی HrHub
                                است — و روی معماری امروز ساخته می‌شود، بدون
                                بازنویسی سیستم.
                            </p>
                        </Reveal>

                        <RevealGroup className="mt-10 grid gap-6 md:grid-cols-3" stagger={0.09}>
                            {ROADMAP_ITEMS.map((item) => (
                                <RevealItem
                                    key={item.title}
                                    className="flex h-full flex-col rounded-2xl border border-white/10 bg-white/5 p-6"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="flex size-11 items-center justify-center rounded-lg bg-brand/15 text-brand">
                                            <item.icon
                                                className="size-5"
                                                aria-hidden
                                            />
                                        </span>
                                        <span className="rounded-full border border-dashed border-white/30 px-2.5 py-1 text-[11px] text-white/60">
                                            در مسیر توسعه
                                        </span>
                                    </div>
                                    <p className="mt-4 font-medium">
                                        {item.title}
                                    </p>
                                    <p className="mt-2 text-sm leading-relaxed text-white/70">
                                        {item.desc}
                                    </p>
                                </RevealItem>
                            ))}
                        </RevealGroup>
                    </div>
                </div>
            </div>
        </section>
    );
}
