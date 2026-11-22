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

// ── rbac fixtures (round-8 DOM verification) ─────────────────────────────
const NOW = "2026-11-20T10:00:00+03:30";
const ROLE = (id, name, display, extra = {}) => ({
    id,
    name,
    display_name: display,
    description: null,
    is_active: true,
    type: "organization",
    inherits_permissions: false,
    parent_id: null,
    created_at: NOW,
    updated_at: NOW,
    ...extra,
});
const ROLES = [
    ROLE(1, "ceo", "مدیرعامل"),
    ROLE(2, "hr-manager", "مدیر منابع انسانی", {
        parent_id: 1,
        inherits_permissions: true,
        description: "مسئول کل چرخهٔ منابع انسانی سازمان",
        matrix_manager_roles: [
            { id: 1, display_name: "مدیرعامل", manager_type: "project" },
        ],
        requirements: {
            min_education: "bachelor",
            min_related_experience_years: 3,
            min_unrelated_experience_years: null,
            fields_of_study: ["معدن"],
            required_skills: ["اصل‌گرایی", "کار تیمی"],
            preferred_skills: ["اکسل پیشرفته"],
            certifications: [],
            description: null,
        },
    }),
    ROLE(3, "hr-expert", "کارشناس منابع انسانی", { parent_id: 2 }),
    ROLE(4, "it-manager", "مدیر فناوری اطلاعات", { parent_id: 1 }),
    ROLE(5, "admin", "مدیر سیستم", { type: "system" }),
];
const CHART_ROLE = (role, users, matrixManagers = []) => ({
    ...role,
    matrix_managers: matrixManagers.map((m) => ({
        role_id: m.id,
        manager_type: "project",
    })),
    children: ROLES.filter((r) => r.parent_id === role.id).map((r) => ({
        id: r.id,
        display_name: r.display_name,
    })),
    users,
    user_count: users.length,
    children_count: ROLES.filter((r) => r.parent_id === role.id).length,
});
const CHART_USER = (id, name, employee = null) => ({
    id,
    name,
    avatar_url: null,
    employee,
});
const CHART_ROLES = [
    CHART_ROLE(ROLES[0], [
        CHART_USER(1, "نمونهٔ کاربر", {
            id: 1,
            first_name: "نمونهٔ",
            last_name: "کاربر",
            personnel_code: "۱۰۰۱",
            degree: "لیسانس",
            field_of_study: "مهندسی صنایع",
            org_tenure_years: 6,
        }),
    ]),
    CHART_ROLE(
        ROLES[1],
        [
            CHART_USER(2, "سارا محمدی", {
                id: 2,
                first_name: "سارا",
                last_name: "محمدی",
                personnel_code: "۱۰۲۳",
                degree: "فوق لیسانس",
                field_of_study: "مدیریت منابع انسانی",
                org_tenure_years: 4,
            }),
            CHART_USER(3, "رضا کریمی"),
        ],
        [{ id: 1, display_name: "مدیرعامل", manager_type: "project" }],
    ),
    CHART_ROLE(ROLES[2], []),
    CHART_ROLE(
        ROLES[3],
        [CHART_USER(4, "مینا رستمی")],
        [{ id: 1, display_name: "مدیرعامل", manager_type: "technical" }],
    ),
    CHART_ROLE(ROLES[4], []),
];
const PERM = (id, name, display, groupId, policyResource = null) => ({
    id,
    name,
    display_name: display,
    group_id: groupId,
    resource: null,
    action: null,
    policy_resource: policyResource,
    created_at: NOW,
    updated_at: NOW,
});
const PERMISSION_GROUPS = [
    {
        id: 1,
        name: "کاربران",
        slug: "users",
        sort_order: 1,
        permissions: [
            PERM(1, "users.view", "مشاهدهٔ کاربران", 1),
            PERM(2, "users.create", "ایجاد کاربر", 1),
            PERM(3, "users.update", "ویرایش کاربر", 1),
        ],
        created_at: NOW,
        updated_at: NOW,
    },
    {
        id: 2,
        name: "نقش‌ها",
        slug: "roles",
        sort_order: 2,
        permissions: [
            PERM(4, "roles.view", "مشاهدهٔ نقش‌ها", 2),
            PERM(5, "roles.create", "ایجاد نقش", 2),
        ],
        created_at: NOW,
        updated_at: NOW,
    },
    {
        id: 3,
        name: "کارمندان",
        slug: "employees",
        sort_order: 3,
        permissions: [
            PERM(6, "employees.view", "مشاهدهٔ کارمندان", 3, "employee"),
            PERM(7, "employees.update", "ویرایش کارمند", 3, "employee"),
        ],
        created_at: NOW,
        updated_at: NOW,
    },
];
const ALL_PERMISSIONS = PERMISSION_GROUPS.flatMap((g) => g.permissions);
const USERS = [
    {
        id: 1,
        name: "نمونهٔ کاربر",
        avatar_url: null,
        email: "sample@example.com",
        is_active: true,
        is_super_admin: true,
        roles: [ROLES[4]],
        active_role: ROLES[4],
        employee: null,
    },
    {
        id: 2,
        name: "سارا محمدی",
        avatar_url: null,
        email: "sara@example.com",
        is_active: true,
        is_super_admin: false,
        roles: [ROLES[1], ROLES[2]],
        active_role: ROLES[1],
        employee: {
            id: 2,
            personnel_code: "۱۰۲۳",
            first_name: "سارا",
            last_name: "محمدی",
        },
    },
    {
        id: 3,
        name: "رضا کریمی",
        avatar_url: null,
        email: "reza@example.com",
        is_active: false,
        is_super_admin: false,
        roles: [],
        active_role: null,
        employee: null,
    },
];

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
    // rbac
    "/api/roles": () => ({
        data: ROLES.map((r) => ({
            ...r,
            parent: r.parent_id ? ROLES.find((x) => x.id === r.parent_id) : null,
        })),
        meta: { current_page: 1, last_page: 1, per_page: 10, total: ROLES.length },
    }),
    "/api/roles/options": () => ({
        data: ROLES.map((r) => ({ id: r.id, label: r.display_name })),
    }),
    "/api/roles/chart": () => ({ data: CHART_ROLES }),
    "/api/roles/chart/export-fields": () => ({
        data: [
            { key: "display_name", label: "نام نمایشی" },
            { key: "name", label: "نام سیستمی" },
            { key: "parent", label: "نقش والد" },
            { key: "user_count", label: "تعداد کاربر" },
        ],
    }),
    "/api/permissions": () => ({ data: PERMISSION_GROUPS }),
    "/api/permissions/search": () => ({
        data: ALL_PERMISSIONS,
        meta: {
            current_page: 1,
            last_page: 1,
            per_page: 50,
            total: ALL_PERMISSIONS.length,
        },
    }),
    "/api/authorization/rule-builder-meta": () => ({
        data: {
            resource_types: [
                {
                    key: "employee",
                    label: "کارمند",
                    attributes: [
                        {
                            key: "department_id",
                            label: "شناسه دپارتمان",
                            type: "integer",
                            operators: ["eq", "ne"],
                        },
                        {
                            key: "name",
                            label: "نام",
                            type: "string",
                            operators: ["eq", "contains"],
                        },
                    ],
                },
                {
                    key: "user",
                    label: "کاربر",
                    attributes: [
                        { key: "id", label: "شناسه", type: "integer", operators: ["eq"] },
                        { key: "email", label: "ایمیل", type: "string", operators: ["eq"] },
                    ],
                },
            ],
            operators: [
                { key: "eq", label: "برابر است با" },
                { key: "ne", label: "برابر نیست با" },
                { key: "contains", label: "شامل" },
                { key: "in", label: "یکی از" },
                { key: "is_null", label: "خالی است" },
            ],
            value_sources: [
                { key: "literal", label: "مقدار ثابت" },
                { key: "actor", label: "ویژگی کاربر" },
                { key: "resource", label: "ویژگی منبع" },
            ],
        },
    }),
    "/api/users": () => ({
        data: USERS,
        meta: { current_page: 1, last_page: 1, per_page: 10, total: USERS.length },
    }),
};

/** Regex GET stubs, checked after the exact table (most specific first). */
const PATTERN_STUBS = [
    [
        /^\/api\/form-options\/([a-z_-]+)\/resolve$/,
        (_match, url) => {
            const values = (url.searchParams.get("values") ?? "").split(",").filter(Boolean);
            return { data: values.map((value) => ({ value, label: value })) };
        },
    ],
    [
        /^\/api\/users\/(\d+)\/authorization$/,
        () => ({
            data: {
                role: ROLES[4],
                permissions: {
                    "users.view": { allowed: true },
                    "users.create": { allowed: true },
                    "users.update": { allowed: true },
                    "roles.view": { allowed: true },
                    "employees.view": { allowed: false },
                },
            },
        }),
    ],
    [
        /^\/api\/users\/(\d+)\/roles$/,
        () => ({
            roles: [ROLES[4], ROLES[1]],
            active_role: ROLES[4],
        }),
    ],
    [
        /^\/api\/users\/(\d+)$/,
        () => ({
            data: {
                ...USERS[0],
                phone: "۰۹۱۲۱۲۳۴۵۶۷",
                username: "sample",
                employee: {
                    id: 1,
                    personnel_code: "۱۰۰۱",
                    first_name: "نمونهٔ",
                    last_name: "کاربر",
                },
            },
        }),
    ],
    [
        /^\/api\/roles\/(\d+)$/,
        () => ({
            data: {
                ...ROLES[1],
                parent: ROLES[0],
                matrix_managers: [{ role_id: 1, manager_type: "project" }],
                children: [ROLES[2]],
                access_rules: [],
                permissions: [],
                permission_groups: [],
            },
        }),
    ],
];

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
        let body;
        let status = 200;
        if (stub) {
            body = stub();
        } else {
            const pattern = PATTERN_STUBS.find(([re]) => re.test(url.pathname));
            if (pattern) {
                body = pattern[1](url.pathname.match(pattern[0]), url);
            } else {
                status = 404;
                body =
                    req.method === "GET"
                        ? { message: "app preview harness: no stub for this path" }
                        : { data: null };
            }
        }
        res.writeHead(status, {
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
