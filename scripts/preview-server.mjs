/**
 * Static preview harness for the built SPA home page.
 *
 * Serves public/build (vite output) with an index.html that mimics
 * resources/views/app.blade.php minus the Blade-only parts (the generated
 * theme.css link and the branding payload are injected as literals), so the
 * public home page can be screenshotted without a Laravel/MySQL stack.
 * API paths answer 404 JSON — every public-route data dependency degrades
 * gracefully (form-options loader catches, branding falls back).
 *
 * Usage: node scripts/preview-server.mjs [port]
 */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname; // repo root
const PORT = Number(process.argv[2] ?? 4173);

const manifest = JSON.parse(
    await readFile(join(ROOT, "public/build/manifest.json"), "utf8"),
);
const entry = manifest["client/src/main.tsx"];
const entryJs = `/build/${entry.file}`;
const entryCss = entry.css?.map((file) => `/build/${file}`) ?? [];

const BRAND = {
    name: "HR Hub",
    sub_name: "سیستم یکپارچهٔ داده‌های سازمانی",
    logo_url: null,
    logotype_url: null,
    favicon_url: null,
    og_image_url: null,
    logo_is_svg: false,
    logotype_is_svg: false,
    primary_color: "#db7868",
    secondary_color: "#1c2538",
    radius: "0.2rem",
    density: "16px",
    font: "arad",
    theme_url: "",
    version: 1,
};

const MIME = {
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".woff2": "font/woff2",
    ".json": "application/json; charset=utf-8",
};

function indexHtml(theme) {
    const prelude =
        theme === "dark"
            ? `<script>try{localStorage.setItem("theme","dark")}catch(e){}</script>`
            : "";
    return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>HR Hub — پیش‌نمایش هوم‌پیج</title>
        ${prelude}
        ${entryCss.map((href) => `<link rel="stylesheet" href="${href}">`).join("\n        ")}
        <script>
            window.__BRANDING__ = ${JSON.stringify(BRAND)};
        </script>
        <script type="module" src="${entryJs}"></script>
    </head>
    <body>
        <div id="app"></div>
    </body>
</html>`;
}

const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);

    if (url.pathname.startsWith("/api/")) {
        res.writeHead(404, { "content-type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ message: "preview harness: api stub" }));
        return;
    }

    if (url.pathname === "/" || url.pathname === "/index.html") {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end(indexHtml(url.searchParams.get("theme")));
        return;
    }

    const rel = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
    const filePath = join(ROOT, "public", rel);

    try {
        const body = await readFile(filePath);
        res.writeHead(200, {
            "content-type": MIME[extname(filePath)] ?? "application/octet-stream",
            "cache-control": "no-store",
        });
        res.end(body);
    } catch {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
        res.end("not found");
    }
});

server.listen(PORT, "127.0.0.1", () => {
    console.log(`home preview: http://127.0.0.1:${PORT}/ (and ?theme=dark)`);
});
