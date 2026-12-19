import { createContext, useState } from "react";

import type { RichTextImageAlign, RichTextImageMap } from "./rich-text-model";

/**
 * The image map reaches an image node through context because Lexical calls
 * the decorator itself — there is no prop to thread through, only what
 * surrounds the composer.
 */
export const RichTextImagesContext = createContext<RichTextImageMap>({});

export function richTextImageJustify(align?: RichTextImageAlign): string {
    if (align === "center") {
        return "justify-center";
    }

    if (align === "end") {
        return "justify-end";
    }

    return "justify-start";
}

/**
 * One image in the minutes: the attached document's serving URL while it is
 * still attached, and the stored alt (or the server's placeholder) when it is
 * not — a deleted document, or a reader without download permission, gets the
 * same quiet fallback instead of a broken icon.
 *
 * Sizing and alignment belong to the caller's frame, so the same value renders
 * identically in the reader and in the editor decorator.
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
            className="block h-auto max-h-96 w-full max-w-full rounded-lg border object-contain"
        />
    );
}
