import { IconArrowDownToArc } from "@tabler/icons-react";

import { Logo, LogoType } from "@/components/navigation";
import { useBranding } from "@/features/settings/hooks/use-branding";
import { COMPANY_NAME } from "@/lib/brand";
import { LandingCta } from "./landing-cta";
import { Reveal, RevealGroup, RevealItem } from "./reveal";

type HeroSectionProps = {
    isAuthenticated: boolean;
};

export function HeroSection({ isAuthenticated }: HeroSectionProps) {
    const { data: branding } = useBranding();

    return (
        <section
            id="home-hero"
            className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden border-b bg-dot-grid pt-24"
        >
            <div className="absolute inset-0 bg-brand-glow" aria-hidden />
            <div
                className="absolute inset-0 bg-linear-to-b from-background/0 via-background/0 to-background"
                aria-hidden
            />

            {/* Mount-time stagger: the hero assembles itself top-to-bottom
                on load instead of appearing fully formed. */}
            <RevealGroup
                trigger="mount"
                stagger={0.09}
                className="relative z-10 mx-auto max-w-3xl px-6 text-center"
            >
                <RevealItem>
                    <Logo className="mx-auto mb-6 size-28" />
                </RevealItem>

                <RevealItem>
                    <h1 className="font-heading text-3xl font-bold md:text-4xl">
                        {/* Uploaded logotype when branding has one; the company
                            name in type otherwise — never the solid placeholder
                            mark a cold deployment would show. */}
                        {branding?.logotype_url ? (
                            <LogoType className="mx-auto w-56 md:w-40" />
                        ) : (
                            <span>{branding?.name ?? COMPANY_NAME}</span>
                        )}
                        <span className="sr-only" aria-hidden>
                            {branding?.name ?? COMPANY_NAME}
                        </span>
                    </h1>
                </RevealItem>

                <RevealItem>
                    <p className="mt-6 text-sm font-medium text-brand">
                        سیستم یکپارچهٔ داده‌های سازمانی
                    </p>
                </RevealItem>

                <RevealItem>
                    <p className="mt-4 font-heading text-2xl font-bold leading-snug md:text-3xl">
                        از یک رزومه،
                        <br className="sm:hidden" /> تا یک{" "}
                        <span className="text-brand">پروندهٔ کامل سازمانی</span>.
                    </p>
                </RevealItem>

                <RevealItem>
                    <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted-foreground">
                        زیرساخت یکپارچهٔ منابع انسانی — جذب، پرسشنامه، پروندهٔ
                        کارکنان و مدارک؛ حالا با گزارش‌های تحلیلی، هوش مصنوعی و
                        اتصال به سیستم‌های سازمان.
                    </p>
                </RevealItem>

                <RevealItem>
                    <LandingCta
                        isAuthenticated={isAuthenticated}
                        variant="hero"
                    />
                </RevealItem>
            </RevealGroup>

            <div className="absolute bottom-8 left-1/2 -translate-x-1/2">
                <Reveal delay={0.6}>
                    <IconArrowDownToArc className="size-6 animate-bounce rounded-full border border-muted-foreground/30 text-muted-foreground/50" />
                </Reveal>
            </div>
        </section>
    );
}
