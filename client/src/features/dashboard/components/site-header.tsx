import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { AppBreadcrumb } from "@/components/layout/app-breadcrumb";
import { CommandPaletteTrigger } from "@/components/command-palette/command-palette";
import { NotificationsBell } from "@/components/navigation/notifications-bell";
import { ThemeToggle } from "@/components/navigation/theme-toggle";

export function SiteHeader() {
    return (
        <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
            <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
                <SidebarTrigger className="-ms-1" />
                <Separator
                    orientation="vertical"
                    className="mx-2 h-4 data-vertical:self-auto"
                />
                <AppBreadcrumb />

                <div className="ms-auto flex items-center gap-1">
                    <CommandPaletteTrigger />
                    <NotificationsBell />
                    <ThemeToggle />
                </div>
            </div>
        </header>
    );
}