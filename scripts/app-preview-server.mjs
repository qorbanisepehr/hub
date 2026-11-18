/**
 * LOCAL VERIFICATION HARNESS — NOT PART OF ANY PATCH.
 *
 * Serves the built SPA like scripts/preview-server.mjs, but seeds an
 * authenticated session and stubs the endpoints the app shell needs
 * (auth/me, authorization, form-options, notifications, dashboard
 * reports), so the protected layout — sidebar, header, route
 * transitions, dialogs — can be screenshotted without Laravel.
 *
 * Usage: node scripts/app-preview-server.mjs [port]
 */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname; // repo root
const PORT = Number(process.argv[2] ?? 4174);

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

const USER = {
    id: 1,
    name: "نمونهٔ کاربر",
    avatar_url: null,
    email: "sample@example.com",
    phone: null,
    username: "sample",
    is_active: true,
    is_super_admin: true,
    active_role_id: 1,
    roles: [],
    active_role: {
        id: 1,
        name: "admin",
        display_name: "مدیر سیستم",
        description: null,
        is_active: true,
        inherits_permissions: false,
        parent_id: null,
    },
    permissions: [],
    employee: null,
};

const EMPTY_PAGE = {
    data: [],
    meta: { current_page: 1, last_page: 1, per_page: 10, total: 0 },
};

/** GET stubs keyed by path (query string stripped). */
const STUBS = {
    "/api/auth/me": () => ({ data: USER }),
    "/api/auth/me/authorization": () => ({
        data: { role: USER.active_role, permissions: {} },
    }),
    "/api/form-options": () => ({ data: {} }),
    "/api/notifications": () => EMPTY_PAGE,
    "/api/notifications/unread-count": () => ({ data: { count: 0 } }),
    "/api/reports/unified-inbox": () => EMPTY_PAGE,
    "/api/reports/attendance": () => ({
        ...EMPTY_PAGE,
        report: "attendance",
        generated_at: new Date().toISOString(),
        freshness: "live",
        metadata: {},
        warnings: [],
    }),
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
        <title>HR Hub — پیش‌نمایش شل اپ</title>
        ${prelude}
        <script>try{localStorage.setItem("auth-session","true")}catch(e){}</script>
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

const MIME = {
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".woff2": "font/woff2",
    ".json": "application/json; charset=utf-8",
};

const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);

    if (url.pathname.startsWith("/api/")) {
        const stub = STUBS[url.pathname];
        const body = stub
            ? stub()
            : req.method === "GET"
              ? { message: "app preview harness: no stub for this path" }
              : { data: null };
        res.writeHead(stub ? 200 : 404, {
            "content-type": "application/json; charset=utf-8",
        });
        res.end(JSON.stringify(body));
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
        // SPA fallback so deep links like /dashboard resolve.
        if (!extname(url.pathname)) {
            res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
            res.end(indexHtml(url.searchParams.get("theme")));
            return;
        }
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
        res.end("not found");
    }
});

server.listen(PORT, "127.0.0.1", () => {
    console.log(`app preview: http://127.0.0.1:${PORT}/dashboard (and ?theme=dark)`);
});
