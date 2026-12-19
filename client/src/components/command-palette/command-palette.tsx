/**
 * The ⌘K command palette — provider, global hotkey, and the header trigger.
 *
 * The dialog itself (Base UI dialog + cmdk + the navigation walk) is an
 * async chunk behind React.lazy: a signed-in session only downloads it on
 * the first open, and the chunk is pre-warmed the moment the user touches
 * the trigger so the first open still feels instant.
 */
import {
    createContext,
    lazy,
    Suspense,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";

import { Button } from "@/components/ui/button";
import IconSearch from "@tabler/icons-react/icons/IconSearch";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const CommandPaletteDialog = lazy(() => import("./command-palette-dialog"));

const isMac =
    typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);

/** Pull the dialog chunk ahead of the first open (pointer/focus warmth). */
function prewarm(): void {
    void import("./command-palette-dialog");
}

interface CommandPaletteContextValue {
    open: boolean;
    setOpen: (open: boolean) => void;
    toggle: () => void;
}

const CommandPaletteContext =
    createContext<CommandPaletteContextValue | null>(null);

export function useCommandPalette(): CommandPaletteContextValue {
    const context = useContext(CommandPaletteContext);
    if (context === null) {
        throw new Error(
            "useCommandPalette must be used within a <CommandPaletteProvider>",
        );
    }
    return context;
}

export function CommandPaletteProvider({ children }: { children: ReactNode }) {
    // Once opened, the dialog stays mounted (hidden by Base UI when closed)
    // so closing plays its exit animation instead of vanishing mid-flight.
    const [palette, setPaletteState] = useState({
        open: false,
        everOpened: false,
    });

    const setOpen = useCallback(
        (next: boolean | ((previous: boolean) => boolean)) => {
            setPaletteState((previous) => {
                const open =
                    typeof next === "function" ? next(previous.open) : next;
                const everOpened = previous.everOpened || open;

                if (
                    open === previous.open &&
                    everOpened === previous.everOpened
                ) {
                    return previous;
                }

                return { open, everOpened };
            });
        },
        [],
    );

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            // Ctrl+K / ⌘K everywhere in the signed-in shell, including while
            // an input has focus — the universal palette convention.
            if (
                (event.ctrlKey || event.metaKey) &&
                !event.altKey &&
                event.key.toLowerCase() === "k"
            ) {
                event.preventDefault();
                setOpen((previous) => !previous);
            }
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [setOpen]);

    const value = useMemo<CommandPaletteContextValue>(
        () => ({
            open: palette.open,
            setOpen,
            toggle: () => setOpen((previous) => !previous),
        }),
        [palette.open, setOpen],
    );

    return (
        <CommandPaletteContext.Provider value={value}>
            {children}
            {palette.everOpened && (
                <Suspense fallback={null}>
                    <CommandPaletteDialog
                        open={palette.open}
                        onOpenChange={setOpen}
                    />
                </Suspense>
            )}
        </CommandPaletteContext.Provider>
    );
}

export function CommandPaletteTrigger({ className }: { className?: string }) {
    const { toggle } = useCommandPalette();

    return (
        <Button
            variant="outline"
            aria-label={t("palette.open")}
            aria-keyshortcuts="Control+K Meta+K"
            onClick={toggle}
            onPointerEnter={prewarm}
            onFocus={prewarm}
            className={cn(
                "size-8 p-0 text-muted-foreground sm:h-8 sm:w-56 sm:justify-start sm:gap-2 sm:ps-3 sm:pe-2",
                className,
            )}
        >
            <IconSearch className="size-4 shrink-0" />
            <span className="hidden sm:inline">
                {t("common.searchEllipsis")}
            </span>
            <kbd className="text-muted-foreground ms-auto hidden h-5 items-center rounded border bg-muted px-1.5 font-mono text-[10px] font-medium sm:inline-flex">
                {/* The inner span, not the kbd, carries dir="ltr": the bidi
                    algorithm treats ⌘ as neutral, so in the inherited RTL the
                    Mac variant would render «⌘ K» as «K ⌘». Setting the
                    direction on the kbd itself would instead re-resolve its
                    ms-auto and push the pill off the row's end. */}
                <span dir="ltr">{isMac ? "⌘ K" : "Ctrl K"}</span>
            </kbd>
        </Button>
    );
}
