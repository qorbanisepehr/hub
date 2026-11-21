import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { fetchEmployees } from "@/features/employees/api";
import { SearchSelectModal } from "@/components/shared/search-select-modal";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { t } from "@/lib/i18n";
import { employeeKeys } from "@/lib/query-keys";
import { PAGINATION, DEBOUNCE } from "@/lib/constants";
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
        useInfiniteQuery({
            queryKey: employeeKeys.select(debouncedSearch),
            queryFn: async ({ pageParam = 1 }) => {
                const { data: response } = await fetchEmployees({
                    filter: debouncedSearch || undefined,
                    per_page: PAGINATION.SEARCH_PAGE_SIZE,
                    page: pageParam,
                });
                return response;
            },
            getNextPageParam: (lastPage) =>
                lastPage.meta.current_page < lastPage.meta.last_page
                    ? lastPage.meta.current_page + 1
                    : undefined,
            initialPageParam: 1,
            staleTime: 5 * 60 * 1000,
        });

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
