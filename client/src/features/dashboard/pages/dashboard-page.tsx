import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { getUserDisplayName } from "@/lib/user-display";
import { t } from "@/lib/i18n";
import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import { CartableWidget } from "../widgets/cartable-widget";
import { AttendanceWidget } from "../widgets/attendance-widget";

export function DashboardPage() {
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div className="flex flex-1 flex-col items-center justify-center p-6">
                <div className="text-center space-y-2">
                    <Skeleton className="h-6 w-48 mx-auto" />
                    <Skeleton className="h-4 w-32 mx-auto" />
                </div>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="flex flex-1 flex-col items-center justify-center p-6">
                <p className="text-muted-foreground">
                    {t("dashboard.pleaseLogin")}
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
            <div className="text-center lg:text-start">
                <p className="text-lg font-medium">
                    {t("dashboard.welcome", {
                        name: getUserDisplayName(user),
                    })}
                </p>
                <p className="text-sm text-muted-foreground mt-1">{user.email}</p>
            </div>

            {/* The dashboard's cards settle quickly — a short lift, not the
                marketing page's cinematic reveal (see components/motion). */}
            <RevealGroup
                className="grid grid-cols-1 gap-4 xl:grid-cols-2"
                trigger="mount"
                stagger={0.06}
                distance={12}
                duration={0.4}
            >
                <RevealItem className="h-full">
                    <CartableWidget />
                </RevealItem>
                <RevealItem className="h-full">
                    <AttendanceWidget />
                </RevealItem>
            </RevealGroup>
        </div>
    );
}
