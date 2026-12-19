const workerUrl = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
).toString();

type PdfjsModule = typeof import("pdfjs-dist");

// pdfjs is a megabyte of parser the entry route never needs: it is loaded on
// the first PDF thumbnail render and shared by every later one. The dynamic
// import keeps it out of the entry/shared chunks entirely.
let pdfjsPromise: Promise<PdfjsModule> | null = null;

function loadPdfjs(): Promise<PdfjsModule> {
    return (pdfjsPromise ??= (async () => {
        const pdfjs = await import("pdfjs-dist");

        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

        return pdfjs;
    })());
}

const MAX_CACHE_ENTRIES = 64;

// Rendered pages are shared across every thumbnail/list/lightbox consumer:
// the key is source + page + render width, so concurrent requests coalesce
// onto one in-flight promise and later mounts reuse its data URL.
const thumbnailCache = new Map<string, Promise<string | null>>();

async function renderPdfThumbnailPage({
    pageIndex,
    url,
    width,
}: {
    pageIndex: number;
    url: string;
    width: number;
}): Promise<string | null> {
    try {
        const pdfjsLib = await loadPdfjs();

        const loadingTask = pdfjsLib.getDocument({
            url,
            verbosity: pdfjsLib.VerbosityLevel.ERRORS,
        });
        const doc = await loadingTask.promise;
        const page = await doc.getPage(pageIndex + 1);

        const viewport = page.getViewport({ scale: 1 });
        const scale = width / viewport.width;
        const scaledViewport = page.getViewport({ scale });

        const canvas = document.createElement("canvas");
        canvas.width = scaledViewport.width;
        canvas.height = scaledViewport.height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
            await loadingTask.destroy();

            return null;
        }

        await page.render({
            canvas,
            viewport: scaledViewport,
        }).promise;

        const dataUrl = canvas.toDataURL("image/png");
        await loadingTask.destroy();

        return dataUrl;
    } catch (error) {
        console.error("PDF thumbnail render failed:", error);

        return null;
    }
}

export function renderPdfThumbnailUrl({
    pageIndex,
    url,
    width,
    version,
}: {
    pageIndex: number;
    url: string;
    width: number;
    version?: string;
}): Promise<string | null> {
    const cacheKey = `${url}|${pageIndex}|${width}|${version ?? ""}`;
    const cached = thumbnailCache.get(cacheKey);
    if (cached) {
        thumbnailCache.delete(cacheKey);
        thumbnailCache.set(cacheKey, cached);
        return cached;
    }

    let renderPromise: Promise<string | null>;
    renderPromise = renderPdfThumbnailPage({ pageIndex, url, width }).then(
        (result) => {
            // Never keep a failed render: the next mount should retry.
            if (
                result === null &&
                thumbnailCache.get(cacheKey) === renderPromise
            ) {
                thumbnailCache.delete(cacheKey);
            }
            return result;
        },
    );
    thumbnailCache.set(cacheKey, renderPromise);

    while (thumbnailCache.size > MAX_CACHE_ENTRIES) {
        const oldestKey = thumbnailCache.keys().next().value;
        if (oldestKey === undefined) break;
        thumbnailCache.delete(oldestKey);
    }

    return renderPromise;
}
