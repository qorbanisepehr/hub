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

export async function renderPdfThumbnailUrl({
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
