import { cn } from "@/lib/utils";
import { Reveal } from "@/components/motion/reveal";

type SectionHeadingProps = {
    /** Latin overline tag, e.g. "01 / REPORTING". */
    overline: string;
    /** Persian label shown beside the Latin overline. */
    tag: string;
    title: string;
    lead: string;
    /** Used by the section's aria-labelledby. */
    id: string;
    align?: "start" | "center";
};

/**
 * The landing-page section header: a numbered Latin overline, a large
 * heading and a one-paragraph lead — the same rhythm on every section.
 */
export function SectionHeading({
    overline,
    tag,
    title,
    lead,
    id,
    align = "start",
}: SectionHeadingProps) {
    return (
        <Reveal
            className={cn(
                "max-w-2xl",
                align === "center" && "mx-auto text-center",
            )}
        >
            <p className="flex items-center gap-3 text-xs font-medium tracking-[0.25em] text-brand">
                <span dir="ltr" className="font-mono">
                    {overline}
                </span>
                <span className="h-px w-8 bg-brand/40" aria-hidden />
                <span className="tracking-normal text-muted-foreground">
                    {tag}
                </span>
            </p>
            <h2
                id={id}
                className="mt-4 font-heading text-3xl font-bold leading-tight md:text-4xl"
            >
                {title}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                {lead}
            </p>
        </Reveal>
    );
}
