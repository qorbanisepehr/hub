import { Link } from "@tanstack/react-router";
import IconClipboard from "@tabler/icons-react/icons/IconClipboard";
import IconLayoutDashboard from "@tabler/icons-react/icons/IconLayoutDashboard";
import IconLogin from "@tabler/icons-react/icons/IconLogin";

import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

type LandingCtaProps = {
    isAuthenticated: boolean;
    variant?: "hero" | "bottom";
};

/**
 * The home page call-to-action. Both variants lead with the practical
 * entries — sign in (or jump to the dashboard) and the public hiring
 * questionnaire — so the page serves visitors and staff alike.
 */
export function LandingCta({ isAuthenticated, variant = "bottom" }: LandingCtaProps) {
    const primaryLabel = isAuthenticated
        ? t("home.cta.dashboard")
        : t("home.cta.enter");
    const primaryTo = isAuthenticated ? "/dashboard" : "/login";

    if (variant === "hero") {
        return (
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                <Link to={primaryTo}>
                    <Button size="lg" className="px-8">
                        {isAuthenticated ? (
                            <IconLayoutDashboard className="ml-2 size-4" />
                        ) : (
                            <IconLogin className="ml-2 size-4" />
                        )}
                        {primaryLabel}
                    </Button>
                </Link>
                <Link to="/questionnaire">
                    <Button size="lg" variant="outline" className="px-8">
                        <IconClipboard className="ml-2 size-4" />
                        {t("home.cta.questionnaire")}
                    </Button>
                </Link>
            </div>
        );
    }

    return (
        <div className="rounded-2xl border bg-card p-10 text-center shadow-sm md:p-14">
            <p className="font-heading text-2xl font-bold md:text-3xl">
                {t("home.cta.title")}
            </p>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
                {t("home.cta.description")}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link to={primaryTo}>
                    <Button size="lg" className="px-8">
                        {isAuthenticated ? (
                            <IconLayoutDashboard className="ml-2 size-4" />
                        ) : (
                            <IconLogin className="ml-2 size-4" />
                        )}
                        {primaryLabel}
                    </Button>
                </Link>
                <Link to="/questionnaire">
                    <Button size="lg" variant="outline" className="px-8">
                        <IconClipboard className="ml-2 size-4" />
                        {t("home.cta.questionnaire")}
                    </Button>
                </Link>
            </div>
        </div>
    );
}
