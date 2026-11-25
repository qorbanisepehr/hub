import type { ReactNode } from "react";

import { FieldLegend } from "@/components/ui/field";

/** A legend with its two bulk actions on the same line. */
export function LegendRow({
    legend,
    children,
}: {
    legend: string;
    children: ReactNode;
}) {
    return (
        <div className="flex items-center justify-between gap-2">
            <FieldLegend variant="legend">{legend}</FieldLegend>
            <div className="flex items-center gap-1">{children}</div>
        </div>
    );
}
