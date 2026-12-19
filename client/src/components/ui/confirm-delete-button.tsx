import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import IconTrash from "@tabler/icons-react/icons/IconTrash";

import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

type Props = {
    onConfirm: () => void;
    isPending?: boolean;
    /** Trigger label; doubles as the dialog title (default: «حذف»). */
    label?: string;
    /** Consequence text shown in the dialog (default: the shared message). */
    message?: string;
    /** Confirm-button label inside the dialog. */
    confirmLabel?: string;
    /** Labeled-trigger variant; icon-only triggers are always ghost. */
    variant?: React.ComponentProps<typeof Button>["variant"];
    size?: React.ComponentProps<typeof Button>["size"];
    /** Icon-only trigger (no text). */
    iconOnly?: boolean;
    disabled?: boolean;
    className?: string;
    stopPropagation?: boolean;
    /** Accessible name for icon-only triggers (defaults to `label`). */
    ariaLabel?: string;
};

/**
 * Trash button whose destructive action goes through the shared
 * {@link ConfirmDialog} (F11): click opens an alert dialog with the
 * consequence text instead of the former inline two-step expansion.
 */
export function ConfirmDeleteButton({
    onConfirm,
    isPending = false,
    label = t("common.delete"),
    message = t("common.deleteConfirmMessage"),
    confirmLabel,
    variant = "destructive",
    size,
    iconOnly = false,
    disabled = false,
    className,
    stopPropagation = false,
    ariaLabel,
}: Props) {
    const TriggerIcon = isPending ? IconLoader2 : IconTrash;

    const trigger = iconOnly ? (
        <Button
            variant="ghost"
            size={size ?? "icon-sm"}
            disabled={disabled || isPending}
            className={className}
            aria-label={ariaLabel ?? label}
        >
            <TriggerIcon
                className={isPending ? "size-4 animate-spin" : "size-4"}
            />
        </Button>
    ) : (
        <Button
            variant={variant}
            size={size}
            disabled={disabled || isPending}
            className={className}
        >
            <TriggerIcon
                className={isPending ? "size-4 animate-spin" : "size-4"}
            />
            {label}
        </Button>
    );

    return (
        <ConfirmDialog
            trigger={trigger}
            title={label}
            message={message}
            confirmLabel={confirmLabel}
            onConfirm={onConfirm}
            isPending={isPending}
            stopPropagation={stopPropagation}
        />
    );
}
