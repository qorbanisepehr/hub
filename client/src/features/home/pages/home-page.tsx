import { useAuth } from "@/features/auth";

import { AiSection } from "../components/ai-section";
import { BoardMeetingsSection } from "../components/board-meetings-section";
import { CapabilitiesGrid } from "../components/capabilities-grid";
import { HeroSection } from "../components/hero-section";
import { HomeSubnav } from "../components/home-subnav";
import { ImportSection } from "../components/import-section";
import { IntegrationsSection } from "../components/integrations-section";
import { JourneyStrip } from "../components/journey-strip";
import { LandingCta } from "../components/landing-cta";
import { ReportingSection } from "../components/reporting-section";
import { RoadmapSection } from "../components/roadmap-section";

/**
 * The public home page: the candidate→employee journey as the opening story,
 * then one section per new capability layer (reporting, AI, board meetings,
 * bulk import, integrations), the at-a-glance grid, and the AI roadmap.
 */
export function HomePage() {
    const { isAuthenticated } = useAuth();

    return (
        <>
            <HomeSubnav />
            <HeroSection isAuthenticated={isAuthenticated} />
            <JourneyStrip />
            <ReportingSection />
            <AiSection />
            <BoardMeetingsSection />
            <ImportSection />
            <IntegrationsSection />
            <CapabilitiesGrid />
            <RoadmapSection />

            {/* Closing CTA — the brand-glow bookend to the hero. */}
            <section className="relative overflow-hidden bg-background">
                <div className="absolute inset-0 bg-brand-glow" aria-hidden />
                <div className="relative mx-auto max-w-3xl px-6 py-20 text-center md:py-24">
                    <LandingCta
                        isAuthenticated={isAuthenticated}
                        variant="bottom"
                    />
                </div>
            </section>
        </>
    );
}
