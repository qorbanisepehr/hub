import { createContext, useState } from "react";

import type { RichTextImageMap } from "./rich-text-model";

/**
 * The image map reaches an image node through context because Lexical calls
 * the decorator itself — there is no prop to thread through, only what
 * surrounds the composer.
 */
export const RichTextImagesContext = createContext<RichTextImageMap>({});

/**
 * One image in the minutes: the attached document's serving URL while it is
 * still attached, and the stored alt (or the server's placeholder) when it is
 * not — a deleted document, or a reader without download permission, gets the
 * same quiet fallback instead of a broken icon.
 */
export function RichTextImageValue({
    documentId,
    alt,
    images,
}: {
    documentId: number;
    alt?: string;
    images?: RichTextImageMap;
}) {
    const [broken, setBroken] = useState(false);
    const image = images?.[documentId];

    if (image === undefined || broken) {
        return (
            <span className="text-muted-foreground inline-block rounded border border-dashed px-2 py-1 text-sm">
                {alt || "[تصویر]"}
            </span>
        );
    }

    return (
        <img
            src={image.url}
            alt={alt || image.name}
            onError={() => setBroken(true)}
            className="my-2 max-h-96 max-w-full rounded-lg border"
        />
    );
}
