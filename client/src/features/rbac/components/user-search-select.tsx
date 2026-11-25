import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { t } from "@/lib/i18n";
import { SearchSelectDialog } from "@/components/shared/search-select-dialog";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useUserSearchSelect } from "@/features/rbac/hooks/use-users";
import { DEBOUNCE } from "@/lib/constants";
import { getUserDisplayName } from "@/lib/user-display";
import type { UserListItem } from "@/features/rbac/types";

type UserSearchSelectProps = {
    value?: number | string | null;
    onChange: (item: UserListItem | null) => void;
    placeholder?: string;
    disabled?: boolean;
    excludeIds?: number[];
    hasEmployee?: boolean;
    className?: string;
};

const EMPTY_EXCLUDE_IDS: number[] = [];

export function UserSearchSelect({
    value,
    onChange,
    placeholder = t("rbac.selects.userTitle"),
    disabled = false,
    excludeIds = EMPTY_EXCLUDE_IDS,
    hasEmployee,
    className,
}: UserSearchSelectProps) {
    const navigate = useNavigate();
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebouncedValue(search, DEBOUNCE.SEARCH);

    const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
        useUserSearchSelect(debouncedSearch, hasEmployee);

    const allItems = data?.pages.flatMap((p) => p.data) ?? [];
    const filteredItems = allItems.filter((u) => !excludeIds.includes(u.id));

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
                navigate({ to: "/users/create" })
            }
            placeholder={placeholder}
            modalTitle={t("rbac.selects.userTitle")}
            modalDescription={t("rbac.selects.userDescription")}
            searchPlaceholder={t("rbac.selects.userSearchPlaceholder")}
            emptyText={t("rbac.selects.userEmpty")}
            disabled={disabled}
            getItemKey={(u) => u.id}
            getItemLabel={(u) => getUserDisplayName(u)}
            getItemSubLabel={(u) => u.email}
            getItemDisabled={(u) => !u.is_active}
            className={className}
        />
    );
}
