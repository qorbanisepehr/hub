import { LazyMotion, domAnimation } from "motion/react";

import { useAuth } from "@/features/auth/hooks/use-auth";

import { AiSection } from "../components/ai-section";
import { BoardMeetingsSection } from "../components/board-meetings-section";
import { CapabilitiesGrid } from "../components/capabilities-grid";
import { FlowchartSection } from "../components/flowchart-section";
import { HeroSection } from "../components/hero-section";
import { HomeSubnav } from "../components/home-subnav";
import { ImportSection } from "../components/import-section";
import { IntegrationsSection } from "../components/integrations-section";
import { JourneyStrip } from "../components/journey-strip";
import { LandingCta } from "../components/landing-cta";
import { PillarsSection } from "../components/pillars-section";
import { Reveal } from "@/components/motion/reveal";
import { ReportingSection } from "../components/reporting-section";
import { RoadmapSection } from "../components/roadmap-section";

/**
 * The public home page: the three core pillars as the boldest statement
 * right after the hero, the data flowchart that connects them, then the
 * candidate→employee journey and one section per capability layer (all
 * framed as subsystems of the pillars), the at-a-glance grid, and the AI
 * roadmap.
 *
 * The page keeps its own static LazyMotion (domAnimation) even though the
 * app root provides an async one: the nearest provider wins, so the
 * above-the-fold hero animations run the instant this lazy chunk loads,
 * never racing the root's async feature fetch. Motion itself stays in a
 * shared async chunk — no duplication.
 */
export function HomePage() {
    const { isAuthenticated } = useAuth();

    return (
        <LazyMotion features={domAnimation} strict>
            <HomeSubnav />
            <HeroSection isAuthenticated={isAuthenticated} />
            <PillarsSection />
            <FlowchartSection />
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
                    <Reveal>
                        <LandingCta
                            isAuthenticated={isAuthenticated}
                            variant="bottom"
                        />
                    </Reveal>
                </div>
            </section>
        </LazyMotion>
    );
}
