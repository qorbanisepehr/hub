import { useState, type ReactElement, type ReactNode } from "react";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import IconTrash from "@tabler/icons-react/icons/IconTrash";

import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type TablerIcon = typeof IconTrash;

type ConfirmDialogProps = {
    /** Element rendered as the trigger (a Button, a menu item, ...). */
    trigger?: ReactElement;
    /** Dialog title; defaults to the shared delete label. */
    title: string;
    /** Consequence text: what actually happens when the user confirms. */
    message: ReactNode;
    onConfirm: () => void;
    isPending?: boolean;
    /** Confirm-button label. */
    confirmLabel?: string;
    cancelLabel?: string;
    /** Icon inside the red bubble (and on the confirm button). */
    icon?: TablerIcon;
    /** The trigger sits inside a clickable ancestor (row, card, link). */
    stopPropagation?: boolean;
};

/**
 * The single confirmation flow for destructive actions (F11): a Base UI
 * alert dialog with consequence text and a red destructive confirm button.
 * Guard intensity scales with blast radius — callers pass a `message` that
 * states the consequence («moved to trash», «deleted forever», ...).
 */
export function ConfirmDialog({
    trigger,
    title,
    message,
    onConfirm,
    isPending = false,
    confirmLabel = t("common.confirmDelete"),
    cancelLabel = t("common.cancel"),
    icon: Icon = IconTrash,
    stopPropagation = false,
}: ConfirmDialogProps) {
    const [open, setOpen] = useState(false);
    const ConfirmIcon = isPending ? IconLoader2 : Icon;

    return (
        <AlertDialog open={open} onOpenChange={setOpen}>
            {trigger && (
                <AlertDialogTrigger
                    render={trigger}
                    onClick={
                        stopPropagation
                            ? (event) => event.stopPropagation()
                            : undefined
                    }
                />
            )}
            <AlertDialogContent>
                <AlertDialogHeader>
                    <span className="grid size-10 place-items-center rounded-full bg-destructive/10 text-destructive">
                        <Icon className="size-5" />
                    </span>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    <AlertDialogDescription>{message}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
                    <Button
                        variant="destructive"
                        disabled={isPending}
                        onClick={() => {
                            setOpen(false);
                            onConfirm();
                        }}
                    >
                        <ConfirmIcon
                            className={
                                isPending ? "size-4 animate-spin" : "size-4"
                            }
                        />
                        {confirmLabel}
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
