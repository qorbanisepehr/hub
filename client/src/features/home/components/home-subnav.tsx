import { SUBNAV_SECTIONS } from "../constants";
import { t } from "@/lib/i18n";

/** Smooth-scrolls to a section, honoring the sticky header offset. */
function scrollToSection(id: string) {
    document
        .getElementById(id)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
}

/**
 * Section quick-nav for the home page, mirroring the old landing page's
 * in-page navigation. Desktop only; sections flow naturally on mobile.
 */
export function HomeSubnav() {
    return (
        <nav
            aria-label={t("home.subnav.aria")}
            className="sticky top-16 z-40 hidden border-b bg-background/80 backdrop-blur-md md:block"
        >
            <div className="mx-auto flex max-w-6xl items-center justify-center gap-1 px-6">
                {SUBNAV_SECTIONS.map((section) => (
                    <button
                        key={section.id}
                        type="button"
                        onClick={() => scrollToSection(section.id)}
                        className="rounded-md px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                    >
                        {section.label}
                    </button>
                ))}
            </div>
        </nav>
    );
}
