import { memo, useCallback, useMemo, useState } from "react";
import IconChevronDown from "@tabler/icons-react/icons/IconChevronDown";
import IconPlus from "@tabler/icons-react/icons/IconPlus";
import IconSearch from "@tabler/icons-react/icons/IconSearch";
import IconCircleCheck from "@tabler/icons-react/icons/IconCircleCheck";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { t } from "@/lib/i18n";
import { EmptyState } from "@/components/layout/empty-state";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";

type SearchSelectDialogProps<T> = {
    items: T[];
    isLoading?: boolean;
    isFetchingNextPage?: boolean;
    isSearchPending?: boolean;
    hasNextPage?: boolean;
    fetchNextPage?: () => void;
    searchQuery: string;
    onSearchChange: (query: string) => void;
    value?: number | string | null;
    onChange: (item: T | null) => void;
    onCreateNew?: () => void;
    searchPlaceholder?: string;
    placeholder?: string;
    emptyText?: string;
    disabled?: boolean;
    modalTitle?: string;
    modalDescription?: string;
    getItemKey: (item: T) => number | string;
    getItemLabel: (item: T) => string;
    getItemSubLabel?: (item: T) => string;
    getItemDisabled?: (item: T) => boolean;
    className?: string;
};

function SelectItem<T>({
    item,
    isSelected,
    disabled,
    onSelect,
    getItemKey,
    getItemLabel,
    getItemSubLabel,
}: {
    item: T;
    isSelected: boolean;
    disabled?: boolean;
    onSelect: (key: number | string) => void;
    getItemKey: (item: T) => number | string;
    getItemLabel: (item: T) => string;
    getItemSubLabel?: (item: T) => string;
}) {
    const key = getItemKey(item);
    return (
        <button
            type="button"
            onClick={() => !disabled && onSelect(key)}
            disabled={disabled}
            className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-start text-sm transition-colors outline-none ${
                disabled
                    ? "cursor-not-allowed opacity-50"
                    : "hover:bg-accent hover:text-accent-foreground"
            } ${isSelected ? "bg-accent text-accent-foreground" : ""}`}
        >
            <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">
                    {getItemLabel(item)}
                </span>
                {getItemSubLabel && (
                    <span className="truncate text-xs text-muted-foreground">
                        {getItemSubLabel(item)}
                    </span>
                )}
            </div>
            {isSelected && (
                <IconCircleCheck className="size-4 shrink-0 text-primary" />
            )}
        </button>
    );
}

const SkeletonList = memo(function SkeletonList() {
    return (
        <div className="space-y-1 p-1">
            {Array.from({ length: 5 }).map((_, i) => (
                <div
                    // oxlint-disable-next-line react/no-array-index-key -- static skeleton placeholders
                    key={i}
                    className="flex items-center gap-3 rounded-lg px-2 py-2"
                >
                    <Skeleton className="size-8 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-3.5 w-24" />
                        <Skeleton className="h-3 w-16" />
                    </div>
                </div>
            ))}
        </div>
    );
});

const DialogEmptyState = memo(function DialogEmptyState({ text }: { text: string }) {
    return <EmptyState icon={IconSearch} message={text} variant="compact" />;
});

export function SearchSelectDialog<T>({
    items,
    isLoading = false,
    isFetchingNextPage = false,
    isSearchPending = false,
    hasNextPage = false,
    fetchNextPage,
    searchQuery,
    onSearchChange,
    value,
    onChange,
    onCreateNew,
    searchPlaceholder = t("common.searchPlaceholder"),
    placeholder = t("common.selectPlaceholder"),
    emptyText = t("common.noItemsFound"),
    disabled = false,
    modalTitle = t("common.selectTitle"),
    modalDescription,
    getItemKey,
    getItemLabel,
    getItemSubLabel,
    getItemDisabled,
    className,
}: SearchSelectDialogProps<T>) {
    const [open, setOpen] = useState(false);

    const { scrollRef } = useInfiniteScroll({
        hasNextPage: hasNextPage ?? false,
        isFetchingNextPage: isFetchingNextPage ?? false,
        fetchNextPage: fetchNextPage ?? (() => {}),
    });

    const selectedItemMap = useMemo(() => {
        const map = new Map<number | string, T>();
        for (const item of items) {
            map.set(getItemKey(item), item);
        }
        return map;
    }, [items, getItemKey]);

    const selectedItem = value != null ? selectedItemMap.get(value as number | string) ?? null : null;

    const handleItemSelect = useCallback(
        (key: number | string) => {
            const item = selectedItemMap.get(key);
            if (item) {
                onChange(item);
                setOpen(false);
                onSearchChange("");
            }
        },
        [selectedItemMap, onChange, onSearchChange],
    );

    const handleClear = useCallback(
        (e: React.MouseEvent) => {
            e.stopPropagation();
            onChange(null);
        },
        [onChange],
    );

    const handleOpenChange = useCallback(
        (nextOpen: boolean) => {
            setOpen(nextOpen);
            if (!nextOpen) {
                onSearchChange("");
            }
        },
        [onSearchChange],
    );

    return (
        <ResponsiveDialog
            open={open}
            onOpenChange={handleOpenChange}
            title={modalTitle}
            description={modalDescription}
            trigger={
                <button
                    type="button"
                    disabled={disabled}
                    className={`flex h-8 w-full items-center justify-between gap-2 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm ${className ?? ""}`}
                >
                    <span
                        className={selectedItem ? "" : "text-muted-foreground"}
                    >
                        {selectedItem ? getItemLabel(selectedItem) : placeholder}
                    </span>
                    <span className="flex items-center gap-1">
                        {selectedItem && !disabled && (
                            <span
                                role="button"
                                tabIndex={-1}
                                onClick={handleClear}
                                className="rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
                            >
                                ×
                            </span>
                        )}
                        <IconChevronDown className="size-4 shrink-0 text-muted-foreground" />
                    </span>
                </button>
            }
        >
            <div className="space-y-2">
                <div className="relative">
                    <IconSearch className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder={searchPlaceholder}
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="h-9 ps-8"
                        autoFocus
                    />
                    {isSearchPending && searchQuery && (
                        <IconLoader2 className="absolute end-2.5 top-1/2 size-3.5 -translate-y-1/2 animate-spin text-muted-foreground" />
                    )}
                </div>

                <div
                    ref={scrollRef}
                    className="max-h-72 overflow-y-auto overscroll-contain px-1"
                >
                    {isLoading ? (
                        <SkeletonList />
                    ) : items.length === 0 ? (
                        <DialogEmptyState
                            text={
                                searchQuery ? t("common.noResults") : emptyText
                            }
                        />
                    ) : (
                        <div className="space-y-0.5">
                            {items.map((item) => {
                                const key = getItemKey(item);
                                return (
                                    <SelectItem
                                        key={key}
                                        item={item}
                                        isSelected={key === value}
                                        disabled={
                                            getItemDisabled?.(item) ?? false
                                        }
                                        onSelect={handleItemSelect}
                                        getItemKey={getItemKey}
                                        getItemLabel={getItemLabel}
                                        getItemSubLabel={getItemSubLabel}
                                    />
                                );
                            })}

                            {isFetchingNextPage && (
                                <div className="flex items-center justify-center gap-2 py-2.5">
                                    <IconLoader2 className="size-3.5 animate-spin text-muted-foreground" />
                                    <span className="text-xs text-muted-foreground">
                                        {t("searchSelect.loadingMore")}
                                    </span>
                                </div>
                            )}

                            {!hasNextPage && items.length > 0 && (
                                <p className="py-2 text-center text-xs text-muted-foreground">
                                    {t("searchSelect.loadedCount", {
                                        count: items.length.toLocaleString(
                                            "fa-IR",
                                        ),
                                    })}
                                </p>
                            )}
                        </div>
                    )}
                </div>

                {onCreateNew && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                            onCreateNew();
                            setOpen(false);
                            onSearchChange("");
                        }}
                        className="w-full justify-start gap-2"
                    >
                        <IconPlus className="size-4" />
                        {t("searchSelect.createNew")}
                    </Button>
                )}
            </div>
        </ResponsiveDialog>
    );
}
