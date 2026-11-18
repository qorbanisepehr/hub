import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { useBranding } from "@/features/settings/hooks/use-branding";
import { settingsKeys } from "@/lib/query-keys";
import type { SVGAttributes } from "react";

export const LOGO_VIEWBOX = "0 0 750 750";

export const LOGO_PATH =
    "M0 50C0 22.3858 22.3858 0 50 0H700C727.614 0 750 22.3858 750 50V700C750 727.614 727.614 750 700 750H50C22.3858 750 0 727.614 0 700V50Z";

export const LOGO_TYPE_VIEWBOX = "0 0 950 250";

export const LOGO_TYPE_PATH =
    "M0 50C0 22.3858 22.3858 0 50 0H900C927.614 0 950 22.3858 950 50V200C950 227.614 927.614 250 900 250H50C22.3857 250 0 227.614 0 200V50Z";

const SVG_COLOR_RE =
    /^(?:#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)|hsla?\([^)]*\)|[a-z]+)$/;

const SCRIPT_ELEMENT_RE =
    /<script\b[\s\S]*?<\/script\s*>|<script\b(?:"[^"]*"|'[^']*'|[^'"])*?(?:>|$)/gi;
const EVENT_HANDLER_RE = /\s+on\w+\s*=(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const JAVASCRIPT_URL_RE =
    /\s(?:href|xlink:href)\s*=\s*(["'])\s*javascript:[^"']*\1/gi;

/**
 * Second line of defense for inlined SVG markup. The server already
 * sanitizes SVG uploads with a real allowlist at upload time; this regex
 * pass only guards files stored before that gate existed (or hand-placed on
 * disk). Never treat it as the primary sanitizer.
 */
export function sanitizeSvgContent(svg: string): string {
    return svg
        .replace(SCRIPT_ELEMENT_RE, "")
        .replace(EVENT_HANDLER_RE, "")
        .replace(JAVASCRIPT_URL_RE, "");
}

const NON_COLOR_KEYWORDS = new Set([
    "none",
    "transparent",
    "currentcolor",
    "inherit",
    "initial",
    "unset",
    "revert",
    "revert-layer",
    "context-fill",
    "context-stroke",
]);

function isColorValue(value: string): boolean {
    const v = value.trim().toLowerCase();

    if (v.startsWith("url(")) {
        return false;
    }

    return SVG_COLOR_RE.test(v) && !NON_COLOR_KEYWORDS.has(v);
}

/**
 * Rewrite fixed fill/stroke/stop colors to `currentColor` so an uploaded SVG
 * becomes a monochrome brand mark that follows the configured brand color.
 * `none`, `currentColor`, `transparent` and gradient references are preserved.
 */
export function recolorSvgContent(svg: string): string {
    return svg
        .replace(
            /(fill|stroke|stop-color|color)=(["'])([^"']*)\2/gi,
            (match, attr: string, quote: string, value: string) =>
                isColorValue(value)
                    ? `${attr}=${quote}currentColor${quote}`
                    : match,
        )
        .replace(
            /((?:fill|stroke|stop-color|color):\s*)([^;}"']+)/gi,
            (match, prefix: string, value: string) =>
                isColorValue(value) ? `${prefix}currentColor` : match,
        );
}

async function fetchSvgMarkup(url: string): Promise<string> {
    const response = await fetch(url, { headers: { Accept: "image/svg+xml" } });

    if (!response.ok) {
        throw new Error(`Failed to load the brand mark (${response.status})`);
    }

    return response.text();
}

export type BrandImage = { kind: "svg"; content: string } | { kind: "img" };

/**
 * Resolve an uploaded brand image. The server tells the SPA whether an
 * upload is an SVG (`logo_is_svg` / `logotype_is_svg`); SVG markup is then
 * fetched from the immutable, preloaded versioned URL and rewritten to
 * `currentColor` so it follows the live brand color. The public payload
 * never carries the markup itself. While the (cached) markup loads, callers
 * render their default mark — the default is shown on a cold cache for a
 * moment instead of nothing. Raster uploads render with an `<img>` tag.
 */
export function useBrandImage(
    url: string | null | undefined,
    isSvg?: boolean | null,
): BrandImage | null {
    const svgQuery = useQuery({
        queryKey: settingsKeys.brandingSvg(url ?? ""),
        queryFn: () => fetchSvgMarkup(url!),
        enabled: Boolean(url) && Boolean(isSvg),
        staleTime: Infinity,
        gcTime: Infinity,
        retry: 1,
    });

    return useMemo(() => {
        if (!url) {
            return null;
        }

        if (isSvg) {
            return svgQuery.data
                ? {
                      kind: "svg",
                      content: recolorSvgContent(
                          sanitizeSvgContent(svgQuery.data),
                      ),
                  }
                : null;
        }

        return { kind: "img" };
    }, [url, isSvg, svgQuery.data]);
}

export function Logo({ className, ...props }: SVGAttributes<SVGSVGElement>) {
    const { data } = useBranding();
    const url = data?.logo_url ?? null;
    const image = useBrandImage(url, data?.logo_is_svg);

    if (image?.kind === "img") {
        return (
            <img
                src={url!}
                alt=""
                className={cn("object-contain w-full h-full", className)}
            />
        );
    }

    if (image?.kind === "svg") {
        return (
            <span
                role="img"
                aria-label={t("a11y.logo")}
                className={cn(
                    "brand-svg text-brand w-full h-full [&>svg]:w-full [&>svg]:h-full",
                    className,
                )}
                dangerouslySetInnerHTML={{ __html: image.content }}
            />
        );
    }

    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox={LOGO_VIEWBOX}
            {...props}
            className={cn("text-brand w-full h-full", className)}
        >
            <path d={LOGO_PATH} fill="currentColor" />
        </svg>
    );
}

export function LogoType({
    className,
    ...props
}: SVGAttributes<SVGSVGElement>) {
    const { data } = useBranding();
    const url = data?.logotype_url ?? null;
    const image = useBrandImage(url, data?.logotype_is_svg);

    if (image?.kind === "img") {
        return (
            <img
                src={url!}
                alt=""
                className={cn("object-contain w-full h-full", className)}
            />
        );
    }

    if (image?.kind === "svg") {
        return (
            <span
                role="img"
                aria-label={t("a11y.logotype")}
                className={cn(
                    "brand-svg text-primary w-full h-full [&>svg]:w-full [&>svg]:h-full",
                    className,
                )}
                dangerouslySetInnerHTML={{ __html: image.content }}
            />
        );
    }

    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox={LOGO_TYPE_VIEWBOX}
            {...props}
            className={cn("text-primary w-full h-full", className)}
        >
            <path d={LOGO_TYPE_PATH} fill="currentColor" />
        </svg>
    );
}
