import { Link } from "@tanstack/react-router";
import IconAlertTriangle from "@tabler/icons-react/icons/IconAlertTriangle";
import IconLock from "@tabler/icons-react/icons/IconLock";
import IconSearch from "@tabler/icons-react/icons/IconSearch";
import IconServerOff from "@tabler/icons-react/icons/IconServerOff";

import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { PageLayout } from "@/components/layout/page-layout";

const STATUS_CONFIG: Record<
    number,
    {
        icon: typeof IconAlertTriangle;
        title: string;
        description: string;
    }
> = {
    403: {
        icon: IconLock,
        title: t("errors.forbiddenTitle"),
        description: t("errors.forbiddenDescription"),
    },
    404: {
        icon: IconSearch,
        title: t("errors.notFoundTitle"),
        description: t("errors.notFoundDescription"),
    },
    500: {
        icon: IconServerOff,
        title: t("errors.serverTitle"),
        description: t("errors.serverDescription"),
    },
};

const DEFAULT_CONFIG = {
    icon: IconAlertTriangle,
    title: t("errors.unknownTitle"),
    description: t("errors.unknownDescription"),
};

interface ErrorPageProps {
    status?: number;
    title?: string;
    description?: string;
    homeTo?: string;
    homeLabel?: string;
}

export function ErrorPage({
    status,
    title: customTitle,
    description: customDescription,
    homeTo = "/dashboard",
    homeLabel = t("common.back"),
}: ErrorPageProps) {
    const config = status
        ? (STATUS_CONFIG[status] ?? DEFAULT_CONFIG)
        : DEFAULT_CONFIG;
    const Icon = config.icon;
    const title = customTitle ?? config.title;
    const description = customDescription ?? config.description;

    return (
        <PageLayout>
            <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center py-16">
                <Icon className="size-16 text-muted-foreground/30" />
                <div className="space-y-2">
                    {status && (
                        <p className="text-sm font-medium text-muted-foreground">
                            {status}
                        </p>
                    )}
                    <h1 className="text-2xl font-bold tracking-tight">
                        {title}
                    </h1>
                    <p className="text-sm text-muted-foreground max-w-md">
                        {description}
                    </p>
                </div>
                <Button nativeButton={false} render={<Link to={homeTo} />}>
                    {homeLabel}
                </Button>
            </div>
        </PageLayout>
    );
}
