import { Badge } from "@/components/ui/badge";
import { t } from "@/lib/i18n";

/**
 * The single boolean active/inactive badge (D8): default variant when
 * active, secondary when inactive — one place to restyle if the convention
 * ever changes.
 */
export function ActiveBadge({
    isActive,
    className,
}: {
    isActive: boolean | null | undefined;
    className?: string;
}) {
    const active = Boolean(isActive);
    return (
        <Badge variant={active ? "default" : "secondary"} className={className}>
            {active ? t("common.active") : t("common.inactive")}
        </Badge>
    );
}
