import IconCircleCheck from "@tabler/icons-react/icons/IconCircleCheck";

import type { SectionPoint } from "../constants";
import { RevealGroup, RevealItem } from "@/components/motion/reveal";

type SectionPointsProps = {
    points: SectionPoint[];
};

/** The three key points that close every feature section. */
export function SectionPoints({ points }: SectionPointsProps) {
    return (
        <RevealGroup className="mt-12 grid gap-6 sm:grid-cols-3" stagger={0.08}>
            {points.map((point) => (
                <RevealItem
                    key={point.title}
                    className="flex items-start gap-3"
                >
                    <IconCircleCheck
                        className="mt-0.5 size-5 shrink-0 text-brand"
                        aria-hidden
                    />
                    <div>
                        <p className="text-sm font-medium">{point.title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                            {point.desc}
                        </p>
                    </div>
                </RevealItem>
            ))}
        </RevealGroup>
    );
}
