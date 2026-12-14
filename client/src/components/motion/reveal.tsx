import {
    createContext,
    useContext,
    useMemo,
    type ReactNode,
} from "react";
import { m, useReducedMotion, type Variants } from "motion/react";

/** The reveal easing, carried over from the original CSS reveal. */
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Reveal once, when 15% of the element crosses a viewport shrunk by 8%
 * from the bottom — the same trigger the old IntersectionObserver used.
 */
const VIEWPORT = { once: true, amount: 0.15, margin: "0px 0px -8% 0px" };

/**
 * The marketing-page defaults the public home page was built with: a long,
 * cinematic lift. In-app surfaces pass smaller values (see the dashboard
 * widgets) so cards settle quickly instead of sweeping.
 */
const DEFAULTS = { distance: 24, duration: 0.7 } as const;

type RevealConfig = { distance: number; duration: number };

/** Carries a group's distance/duration down to its RevealItems. */
const RevealConfigContext = createContext<RevealConfig>(DEFAULTS);

/** The fade-and-lift every reveal plays, shared by Reveal and RevealItem. */
function itemVariants({ distance, duration }: RevealConfig): Variants {
    return {
        hidden: { opacity: 0, y: distance },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration, ease: EASE },
        },
    };
}

type RevealProps = {
    children: ReactNode;
    className?: string;
    /** Extra wait in seconds before this reveal starts. */
    delay?: number;
    /** How far the content lifts, in px. */
    distance?: number;
    /** How long the reveal takes, in seconds. */
    duration?: number;
};

/**
 * Scroll-reveal wrapper: fades and lifts its content the first time it
 * enters the viewport. Powered by Motion's whileInView (fired once), so
 * the animation runs on the compositor; users with a reduced-motion
 * preference see the content immediately, without any animation.
 *
 * Must render inside the app's LazyMotion provider (m components) —
 * installed once in `main.tsx`.
 */
export function Reveal({
    children,
    className,
    delay = 0,
    distance = DEFAULTS.distance,
    duration = DEFAULTS.duration,
}: RevealProps) {
    const prefersReducedMotion = useReducedMotion();

    if (prefersReducedMotion) {
        return <div className={className}>{children}</div>;
    }

    return (
        <m.div
            className={className}
            initial={{ opacity: 0, y: distance }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT}
            transition={{ duration, delay, ease: EASE }}
        >
            {children}
        </m.div>
    );
}

type RevealGroupProps = {
    children: ReactNode;
    className?: string;
    /** Seconds between consecutive items. */
    stagger?: number;
    /** Seconds before the first item starts. */
    delay?: number;
    /** How far each item lifts, in px. */
    distance?: number;
    /** How long each item's reveal takes, in seconds. */
    duration?: number;
    /**
     * "inView" (default) waits for the group to scroll into view; "mount"
     * plays immediately, for above-the-fold content such as the hero.
     */
    trigger?: "inView" | "mount";
};

/**
 * A staggered group: fades its RevealItem children in one after another.
 * The group itself only orchestrates the timing — the items carry the
 * fade-and-lift motion (see itemVariants).
 */
export function RevealGroup({
    children,
    className,
    stagger = 0.07,
    delay = 0,
    distance = DEFAULTS.distance,
    duration = DEFAULTS.duration,
    trigger = "inView",
}: RevealGroupProps) {
    const prefersReducedMotion = useReducedMotion();
    const config = useMemo<RevealConfig>(
        () => ({ distance, duration }),
        [distance, duration],
    );

    if (prefersReducedMotion) {
        return <div className={className}>{children}</div>;
    }

    const variants: Variants = {
        hidden: {},
        visible: {
            transition: { staggerChildren: stagger, delayChildren: delay },
        },
    };

    const content = (
        <RevealConfigContext.Provider value={config}>
            {children}
        </RevealConfigContext.Provider>
    );

    if (trigger === "mount") {
        return (
            <m.div
                className={className}
                initial="hidden"
                animate="visible"
                variants={variants}
            >
                {content}
            </m.div>
        );
    }

    return (
        <m.div
            className={className}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT}
            variants={variants}
        >
            {content}
        </m.div>
    );
}

type RevealItemProps = {
    children: ReactNode;
    className?: string;
};

/**
 * One entry of a RevealGroup: fades and lifts in when its turn comes.
 * Without a RevealGroup ancestor it simply renders its content.
 */
export function RevealItem({ children, className }: RevealItemProps) {
    const prefersReducedMotion = useReducedMotion();
    const config = useContext(RevealConfigContext);

    if (prefersReducedMotion) {
        return <div className={className}>{children}</div>;
    }

    return (
        <m.div className={className} variants={itemVariants(config)}>
            {children}
        </m.div>
    );
}
