import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type RevealProps = {
    children: ReactNode;
    className?: string;
    /** Stagger delay in milliseconds, for sibling items entering together. */
    delay?: number;
};

/**
 * Scroll-reveal wrapper: fades and lifts its content in the first time it
 * enters the viewport. The motion itself is plain CSS (`.reveal-item` in
 * app.css) driven by an IntersectionObserver — no animation library. Users
 * with a reduced-motion preference see the content immediately.
 */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
    const ref = useRef<HTMLDivElement>(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const el = ref.current;

        if (!el) {
            return;
        }

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setVisible(true);
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    setVisible(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
        );

        observer.observe(el);

        return () => observer.disconnect();
    }, []);

    return (
        <div
            ref={ref}
            data-visible={visible}
            style={delay > 0 ? { transitionDelay: `${delay}ms` } : undefined}
            className={cn("reveal-item", className)}
        >
            {children}
        </div>
    );
}
