import { Suspense, lazy, useEffect, useState } from "react";
import { useSelector } from "@tanstack/react-store";
import { useRouterState } from "@tanstack/react-router";

import {
    closePreview,
    navigatePreview,
    previewStore,
} from "./preview-store";

// The lightbox pulls the whole preview stack (carousel, zoom surface) with
// it, and it only ever renders when a preview is actually opened — so it is
// the one piece of the app shell that pays for itself lazily. First open
// shows a blank frame for the chunk's round trip; every open after that is
// cached.
const DocumentPreviewLightbox = lazy(() =>
    import("@/features/documents/components/document-preview-lightbox").then(
        (module) => ({ default: module.DocumentPreviewLightbox }),
    ),
);

/**
 * App-level singleton lightbox. Mounted once in `routes/__root.tsx`; every
 * preview trigger in the app writes to `previewStore` instead of mounting
 * its own lightbox.
 *
 * Closes on route change: previewing a document for an entity the user has
 * left is more confusing than re-opening it. (If UX later wants previews to
 * survive navigation, drop the effect — the store already supports it.)
 */
export function PreviewLightboxHost() {
    const open = useSelector(previewStore, (state) => state.open);
    const items = useSelector(previewStore, (state) => state.items);
    const index = useSelector(previewStore, (state) => state.index);

    const [hasOpened, setHasOpened] = useState(false);

    useEffect(() => {
        if (open && index !== null) {
            setHasOpened(true);
        }
    }, [open, index]);

    const locationHref = useRouterState({
        select: (state) => state.location.href,
    });

    useEffect(() => {
        // Imperative snapshot read: navigation is the only trigger, and the
        // open flag must not be a reactive dependency here.
        if (previewStore.state.open) {
            closePreview();
        }
        // Navigation is the intended trigger; the store snapshot is read
        // imperatively on purpose.
        // oxlint-disable-next-line react/exhaustive-effect-dependencies -- navigation-triggered
    }, [locationHref]);

    // Nothing until the first preview is opened: the preview chunk (and the
    // carousel/zoom stack inside it) is fetched on first use only, then kept
    // mounted so later opens behave exactly as before.
    if (!hasOpened) {
        return null;
    }

    return (
        <Suspense fallback={null}>
            <DocumentPreviewLightbox
                documents={items}
                currentIndex={index ?? 0}
                open={open && index !== null}
                onClose={closePreview}
                onNavigate={navigatePreview}
            />
        </Suspense>
    );
}
