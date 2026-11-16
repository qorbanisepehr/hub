import { IconCircleCheck } from "@tabler/icons-react";

import type { SectionPoint } from "../constants";
import { Reveal } from "./reveal";

type SectionPointsProps = {
    points: SectionPoint[];
};

/** The three key points that close every feature section. */
export function SectionPoints({ points }: SectionPointsProps) {
    return (
        <div className="mt-12 grid gap-6 sm:grid-cols-3">
            {points.map((point, index) => (
                <Reveal
                    key={point.title}
                    delay={index * 80}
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
                </Reveal>
            ))}
        </div>
    );
}
