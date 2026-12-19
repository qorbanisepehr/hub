/**
 * The ⌘K command palette dialog — the async half of the palette. Everything
 * heavy (Base UI dialog + cmdk + the navigation walk) lives in this chunk,
 * fetched on the first open and pre-warmed on trigger hover/focus.
 */
import { useMemo, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import IconDeviceLaptop from "@tabler/icons-react/icons/IconDeviceLaptop";
import IconLogout from "@tabler/icons-react/icons/IconLogout";
import IconMoon from "@tabler/icons-react/icons/IconMoon";
import IconSun from "@tabler/icons-react/icons/IconSun";
import IconUserCircle from "@tabler/icons-react/icons/IconUserCircle";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { useAuthorization } from "@/features/auth/hooks/use-authorization";
import { NAV_ITEMS, type NavItem } from "@/features/dashboard/nav-items";
import { useTheme } from "@/components/ui/theme-provider";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { t } from "@/lib/i18n";

interface PaletteEntry {
    /** Visible label — the sidebar's leaf title. */
    title: string;
    url: string;
    icon?: ReactNode;
    /** Search haystack: the leaf plus its ancestor section titles. */
    value: string;
    /** Ancestor section, shown as a muted suffix (e.g. «تنظیمات»). */
    parent?: string;
}

/**
 * Mirrors the sidebar's visibility rules exactly: a top-level leaf is gated
 * by its own permission; a group's children by the group's gate alone (the
 * sidebar renders grouped children unguarded once the group passes —
 * PermissionGuard "any" mode on the parent). The tree is two levels deep,
 * same depth the sidebar itself renders.
 */
function collectEntries(
    items: NavItem[],
    passes: (permission?: string | string[]) => boolean,
): PaletteEntry[] {
    const entries: PaletteEntry[] = [];

    for (const item of items) {
        if (item.children) {
            if (!passes(item.permission)) {
                continue;
            }
            for (const child of item.children) {
                if (child.url === undefined) {
                    continue;
                }
                entries.push({
                    title: child.title,
                    url: child.url,
                    icon: child.icon,
                    value: `${item.title} ${child.title}`,
                    parent: item.title,
                });
            }
            continue;
        }

        if (item.url === undefined || !passes(item.permission)) {
            continue;
        }
        entries.push({
            title: item.title,
            url: item.url,
            icon: item.icon,
            value: item.title,
        });
    }

    return entries;
}

/** Normalize Persian/Arabic variants so «نقشها» finds «نقش‌ها» and back. */
function normalizeFa(input: string): string {
    return (
        input
            .toLowerCase()
            // ZWNJ — the invisible half of words like «نقش‌ها»
            .replace(/\u200c/g, "")
            // Arabic variants → their Persian counterparts
            .replace(/[يى]/g, "ی")
            .replace(/ك/g, "ک")
            .replace(/[ۀة]/g, "ه")
            .replace(/[أإ]/g, "ا")
            // Diacritics (fatha, kasra, …)
            .replace(/[\u064B-\u065F]/g, "")
            .replace(/\s+/g, " ")
            .trim()
    );
}

function persianFilter(value: string, search: string): number {
    const needle = normalizeFa(search);
    if (needle === "") {
        return 1;
    }
    return normalizeFa(value).includes(needle) ? 1 : 0;
}

export default function CommandPaletteDialog({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const navigate = useNavigate();
    const { canAny } = useAuthorization();
    const { setTheme } = useTheme();
    const { logout } = useAuth();

    const entries = useMemo(() => {
        const passes = (permission?: string | string[]) =>
            permission === undefined ||
            canAny(Array.isArray(permission) ? permission : [permission]);

        // «حساب کاربری» lives in the user menu rather than the sidebar, but
        // it is a signed-in destination like any other.
        const profile: PaletteEntry = {
            title: t("common.account"),
            url: "/profile",
            icon: <IconUserCircle />,
            value: t("common.account"),
        };

        return [...collectEntries(NAV_ITEMS, passes), profile];
    }, [canAny]);

    const go = (url: string) => {
        onOpenChange(false);
        void navigate({ to: url as never });
    };

    const act = (action: () => void) => {
        onOpenChange(false);
        action();
    };

    const handleLogout = async () => {
        try {
            await logout();
            void navigate({ to: "/login" });
        } catch {
            // handled by useAuth
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                showCloseButton={false}
                className="inset-x-0 top-[12%] bottom-auto my-0 overflow-hidden p-0 pb-2 sm:top-[16%] sm:max-w-lg"
            >
                <DialogTitle className="sr-only">
                    {t("palette.title")}
                </DialogTitle>
                <Command loop filter={persianFilter}>
                    <CommandInput placeholder={t("palette.placeholder")} />
                    <CommandList className="max-h-[min(24rem,50vh)]">
                        <CommandEmpty>{t("common.noResults")}</CommandEmpty>
                        <CommandGroup heading={t("palette.pages")}>
                            {entries.map((entry) => (
                                <CommandItem
                                    key={entry.url}
                                    value={entry.value}
                                    onSelect={() => go(entry.url)}
                                >
                                    {entry.icon}
                                    <span>{entry.title}</span>
                                    {entry.parent && (
                                        <span className="text-muted-foreground ms-auto rounded-sm border border-border bg-muted px-1.5 py-0.5 text-xs">
                                            {entry.parent}
                                        </span>
                                    )}
                                </CommandItem>
                            ))}
                        </CommandGroup>
                        <CommandGroup heading={t("palette.actions")}>
                            <CommandItem
                                onSelect={() =>
                                    act(() => setTheme("light"))
                                }
                            >
                                <IconSun />
                                {t("palette.themeLight")}
                            </CommandItem>
                            <CommandItem
                                onSelect={() => act(() => setTheme("dark"))}
                            >
                                <IconMoon />
                                {t("palette.themeDark")}
                            </CommandItem>
                            <CommandItem
                                onSelect={() =>
                                    act(() => setTheme("system"))
                                }
                            >
                                <IconDeviceLaptop />
                                {t("palette.themeSystem")}
                            </CommandItem>
                            <CommandItem
                                onSelect={() => act(() => void handleLogout())}
                            >
                                <IconLogout />
                                {t("common.logout")}
                            </CommandItem>
                        </CommandGroup>
                    </CommandList>
                </Command>
            </DialogContent>
        </Dialog>
    );
}
