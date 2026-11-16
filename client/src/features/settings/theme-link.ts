const THEME_LINK_SELECTOR = 'link[data-theme-stylesheet]';

/**
 * Point the <link data-theme-stylesheet> emitted by the Blade layout at the
 * given versioned theme URL. The stylesheet is generated server-side on
 * save, so swapping the href (its version query param) makes the browser
 * fetch the fresh theme.css and apply the saved colors / radius / density /
 * font without a full page reload. The link is only ever swapped, never
 * duplicated; if it is missing (e.g. a stale cached document) it is created.
 */
export function syncThemeLink(themeUrl: string | null | undefined): void {
    if (!themeUrl) {
        return;
    }

    let link = document.querySelector<HTMLLinkElement>(THEME_LINK_SELECTOR);

    if (!link) {
        link = document.createElement("link");
        link.rel = "stylesheet";
        link.dataset.themeStylesheet = "";
        document.head.appendChild(link);
    }

    // Compare the raw attribute — link.href would resolve to an absolute URL.
    if (link.getAttribute("href") !== themeUrl) {
        link.setAttribute("href", themeUrl);
    }
}
