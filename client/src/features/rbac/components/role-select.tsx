import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { t } from "@/lib/i18n";
import { useRoles } from "@/features/rbac/hooks/use-roles";
import { PAGINATION } from "@/lib/constants";
import type { Role } from "@/features/rbac/types";

interface RoleSelectProps {
    value?: string;
    onValueChange: (value: string | null) => void;
    placeholder?: string;
    clearable?: boolean;
    clearLabel?: string;
    disabled?: boolean;
    excludeIds?: number[];
}

const EMPTY_EXCLUDE_IDS: number[] = [];

export function RoleSelect({
    value,
    onValueChange,
    placeholder = t("rbac.selects.roleTitle"),
    clearable = false,
    clearLabel = t("rbac.selects.none"),
    disabled = false,
    excludeIds = EMPTY_EXCLUDE_IDS,
}: RoleSelectProps) {
    const { data: rolesData, isLoading } = useRoles();

    const roles =
        rolesData?.filter((role) => !excludeIds.includes(role.id)) ?? [];
    const visibleRoles = roles.slice(0, PAGINATION.MAX_SELECT_OPTIONS);
    const hiddenCount = roles.length - visibleRoles.length;
    const roleMap = new Map<string, string>(
        roles.map((r: Role) => [String(r.id), r.display_name]),
    );

    return (
        <Select
            value={value ?? null}
            onValueChange={(val) => onValueChange(val === "__clear__" ? null : val)}
            disabled={disabled || isLoading}
            itemToStringLabel={(val) => {
                if (!val) return "";
                if (val === "__clear__") return clearLabel;
                return roleMap.get(val as string) ?? val;
            }}
        >
            <SelectTrigger>
                <SelectValue placeholder={isLoading ? t("rbac.selects.loading") : placeholder} />
            </SelectTrigger>
            <SelectContent>
                {clearable && value && (
                    <SelectItem value="__clear__">{clearLabel}</SelectItem>
                )}
                {visibleRoles.map((role: Role) => (
                    <SelectItem key={role.id} value={String(role.id)}>
                        {role.display_name}
                    </SelectItem>
                ))}
                {hiddenCount > 0 && (
                    <SelectItem
                        value={`__hidden_${String(hiddenCount)}`}
                        disabled
                    >
                        {t("rbac.selects.moreOptions", {
                            n: hiddenCount.toLocaleString("fa-IR"),
                        })}
                    </SelectItem>
                )}
            </SelectContent>
        </Select>
    );
}
