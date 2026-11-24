import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { SearchSelectModal } from "@/components/shared/search-select-modal";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useEmployeeSearchSelect } from "@/features/employees/hooks/use-employees";
import { t } from "@/lib/i18n";
import { DEBOUNCE } from "@/lib/constants";
import type { Employee } from "@/features/employees/types";

type EmployeeSearchSelectProps = {
    value?: number | string | null;
    onChange: (item: Employee | null) => void;
    placeholder?: string;
    disabled?: boolean;
    excludeIds?: number[];
    className?: string;
};

const EMPTY_EXCLUDE_IDS: number[] = [];

export function EmployeeSearchSelect({
    value,
    onChange,
    placeholder = t("employees.searchSelect.placeholder"),
    disabled = false,
    excludeIds = EMPTY_EXCLUDE_IDS,
    className,
}: EmployeeSearchSelectProps) {
    const navigate = useNavigate();
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebouncedValue(search, DEBOUNCE.SEARCH);

    const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
        useEmployeeSearchSelect(debouncedSearch);

    const allItems = data?.pages.flatMap((p) => p.data) ?? [];
    const filteredItems = allItems.filter((e) => !excludeIds.includes(e.id));

    return (
        <SearchSelectModal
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
                navigate({ to: "/employees/create" })
            }
            placeholder={placeholder}
            modalTitle={t("employees.searchSelect.placeholder")}
            modalDescription={t("employees.searchSelect.modalDescription")}
            searchPlaceholder={t("employees.searchSelect.searchPlaceholder")}
            emptyText={t("employees.searchSelect.empty")}
            disabled={disabled}
            getItemKey={(e) => e.id}
            getItemLabel={(e) => `${e.first_name} ${e.last_name}`}
            getItemSubLabel={(e) => t("employees.list.codePrefix", { code: e.personnel_code })}
            className={className}
        />
    );
}
