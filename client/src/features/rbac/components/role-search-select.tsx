import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { t } from "@/lib/i18n";
import { SearchSelectDialog } from "@/components/shared/search-select-dialog";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useRoleSearchSelect } from "@/features/rbac/hooks/use-roles";
import { DEBOUNCE } from "@/lib/constants";
import type { Role } from "@/features/rbac/types";

type RoleSearchSelectProps = {
    value?: number | string | null;
    onChange: (item: Role | null) => void;
    placeholder?: string;
    disabled?: boolean;
    excludeIds?: number[];
    className?: string;
};

const EMPTY_EXCLUDE_IDS: number[] = [];

export function RoleSearchSelect({
    value,
    onChange,
    placeholder = t("rbac.selects.roleTitle"),
    disabled = false,
    excludeIds = EMPTY_EXCLUDE_IDS,
    className,
}: RoleSearchSelectProps) {
    const navigate = useNavigate();
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebouncedValue(search, DEBOUNCE.SEARCH);

    const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
        useRoleSearchSelect(debouncedSearch);

    const allItems = data?.pages.flatMap((p) => p.data) ?? [];
    const filteredItems = allItems.filter((r) => !excludeIds.includes(r.id));

    return (
        <SearchSelectDialog
            items={filteredItems}
            isLoading={isLoading}
            isFetchingNextPage={isFetchingNextPage}
            isSearchPending={search !== debouncedSearch}
            hasNextPage={hasNextPage ?? false}
            fetchNextPage={fetchNextPage}
            searchQuery={search}
            onSearchChange={setSearch}
            value={value}
            onChange={onChange}
            onCreateNew={() =>
                navigate({ to: "/roles/create" })
            }
            placeholder={placeholder}
            modalTitle={t("rbac.selects.roleTitle")}
            modalDescription={t("rbac.selects.roleDescription")}
            searchPlaceholder={t("rbac.selects.roleSearchPlaceholder")}
            emptyText={t("rbac.selects.roleEmpty")}
            disabled={disabled}
            getItemKey={(r) => r.id}
            getItemLabel={(r) => r.display_name}
            getItemSubLabel={(r) => r.description ?? ""}
            getItemDisabled={(r) => !r.is_active}
            className={className}
        />
    );
}
