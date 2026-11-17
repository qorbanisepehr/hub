import { m, useReducedMotion, type Variants } from "motion/react";
import type { ReactNode } from "react";

/** The reveal easing, carried over from the previous CSS reveal. */
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Reveal once, when 15% of the element crosses a viewport shrunk by 8%
 * from the bottom — the same trigger the old IntersectionObserver used.
 */
const VIEWPORT = { once: true, amount: 0.15, margin: "0px 0px -8% 0px" };

/** The fade-and-lift every reveal plays, shared by Reveal and RevealItem. */
const ITEM_VARIANTS: Variants = {
    hidden: { opacity: 0, y: 24 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.7, ease: EASE },
    },
};

type RevealProps = {
    children: ReactNode;
    className?: string;
    /** Extra wait in seconds before this reveal starts. */
    delay?: number;
};

/**
 * Scroll-reveal wrapper: fades and lifts its content the first time it
 * enters the viewport. Powered by Motion's whileInView (fired once), so
 * the animation runs on the compositor; users with a reduced-motion
 * preference see the content immediately, without any animation.
 *
 * Must render inside the page's LazyMotion provider (m components).
 */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
    const prefersReducedMotion = useReducedMotion();

    if (prefersReducedMotion) {
        return <div className={className}>{children}</div>;
    }

    return (
        <m.div
            className={className}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT}
            transition={{ duration: 0.7, delay, ease: EASE }}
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
    /**
     * "inView" (default) waits for the group to scroll into view; "mount"
     * plays immediately, for above-the-fold content such as the hero.
     */
    trigger?: "inView" | "mount";
};

/**
 * A staggered group: fades its RevealItem children in one after another.
 * The group itself only orchestrates the timing — the items carry the
 * fade-and-lift motion (see ITEM_VARIANTS).
 */
export function RevealGroup({
    children,
    className,
    stagger = 0.07,
    delay = 0,
    trigger = "inView",
}: RevealGroupProps) {
    const prefersReducedMotion = useReducedMotion();

    if (prefersReducedMotion) {
        return <div className={className}>{children}</div>;
    }

    const variants: Variants = {
        hidden: {},
        visible: {
            transition: { staggerChildren: stagger, delayChildren: delay },
        },
    };

    if (trigger === "mount") {
        return (
            <m.div
                className={className}
                initial="hidden"
                animate="visible"
                variants={variants}
            >
                {children}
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
            {children}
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

    if (prefersReducedMotion) {
        return <div className={className}>{children}</div>;
    }

    return (
        <m.div className={className} variants={ITEM_VARIANTS}>
            {children}
        </m.div>
    );
}
