import * as React from "react";
import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

/**
 * Base UI alert dialog. Unlike Dialog it renders role="alertdialog",
 * ignores backdrop clicks and always traps focus: the user must make an
 * explicit choice. Never mount a close (X) button inside it — offer
 * AlertDialogCancel / an explicit action button instead.
 */
function AlertDialog({ ...props }: AlertDialogPrimitive.Root.Props) {
    return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />;
}

function AlertDialogTrigger({
    ...props
}: AlertDialogPrimitive.Trigger.Props) {
    return (
        <AlertDialogPrimitive.Trigger
            data-slot="alert-dialog-trigger"
            {...props}
        />
    );
}

function AlertDialogContent({
    className,
    children,
    ...props
}: AlertDialogPrimitive.Popup.Props) {
    return (
        <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal">
            <AlertDialogPrimitive.Backdrop
                data-slot="alert-dialog-overlay"
                className={cn(
                    "fixed inset-0 isolate z-50 bg-black/10 supports-backdrop-filter:backdrop-blur-xs transition-opacity duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none",
                )}
            />
            <AlertDialogPrimitive.Popup
                data-slot="alert-dialog-content"
                className={cn(
                    "fixed inset-0 z-50 m-auto grid h-fit w-full max-w-[calc(100%-2rem)] rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 outline-1 -outline-offset-1 outline-transparent transition-[opacity,translate,scale] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] data-starting-style:translate-y-1 data-starting-style:scale-[0.97] data-starting-style:opacity-0 data-ending-style:translate-y-1 data-ending-style:scale-[0.97] data-ending-style:opacity-0 motion-reduce:transition-none sm:max-w-sm",
                    className,
                )}
                {...props}
            >
                {children}
            </AlertDialogPrimitive.Popup>
        </AlertDialogPrimitive.Portal>
    );
}

function AlertDialogHeader({
    className,
    ...props
}: React.ComponentProps<"div">) {
    return (
        <div
            data-slot="alert-dialog-header"
            className={cn("flex flex-col items-center gap-2 text-center", className)}
            {...props}
        />
    );
}

function AlertDialogFooter({
    className,
    ...props
}: React.ComponentProps<"div">) {
    return (
        <div
            data-slot="alert-dialog-footer"
            className={cn(
                "mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center",
                className,
            )}
            {...props}
        />
    );
}

function AlertDialogTitle({
    className,
    ...props
}: AlertDialogPrimitive.Title.Props) {
    return (
        <AlertDialogPrimitive.Title
            data-slot="alert-dialog-title"
            className={cn("font-heading text-base leading-none font-medium", className)}
            {...props}
        />
    );
}

function AlertDialogDescription({
    className,
    ...props
}: AlertDialogPrimitive.Description.Props) {
    return (
        <AlertDialogPrimitive.Description
            data-slot="alert-dialog-description"
            className={cn(
                "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
                className,
            )}
            {...props}
        />
    );
}

/** Cancel button: closes the dialog without running any action. */
function AlertDialogCancel({
    className,
    ...props
}: AlertDialogPrimitive.Close.Props) {
    return (
        <AlertDialogPrimitive.Close
            data-slot="alert-dialog-cancel"
            render={<Button variant="outline" />}
            {...props}
        />
    );
}

export {
    AlertDialog,
    AlertDialogTrigger,
    AlertDialogContent,
    AlertDialogHeader,
    AlertDialogFooter,
    AlertDialogTitle,
    AlertDialogDescription,
    AlertDialogCancel,
};
