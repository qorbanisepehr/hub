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

// ── round-9 fixtures: unified inbox (کارتابل), attendance, notifications ────
const INBOX_ITEMS = [
    {
        source: "automation",
        sender: {
            matched: true,
            display_name: "سارا محمدی",
            username: "sara",
            avatar_url: null,
            org_role: "کارشناس منابع انسانی",
            user_id: 2,
            external_name: null,
        },
        document_number: "۱۲۳۴",
        title: "نامهٔ اداری داخلی",
        document_type: "letter",
        received_at: "2026-11-19T09:30:00+03:30",
        cartable_action: "action_required",
        status: "unseen",
        external_reference: "automation:1001",
        external_url: null,
    },
    {
        source: "rahkaran",
        sender: {
            matched: false,
            display_name: "شرکت راهکاران",
            username: null,
            avatar_url: null,
            org_role: null,
            user_id: null,
            external_name: "شرکت راهکاران",
        },
        document_number: "۸۸",
        title: "درخواست مرخصی",
        document_type: "request",
        received_at: "2026-11-18T14:05:00+03:30",
        cartable_action: "signature",
        status: "seen",
        external_reference: "rahkaran:1002",
        external_url: "https://example.com/rahkaran/1002",
    },
    {
        source: "bizagi",
        sender: {
            matched: true,
            display_name: "مینا رستمی",
            username: "mina",
            avatar_url: null,
            org_role: "مدیر فناوری اطلاعات",
            user_id: 4,
            external_name: null,
        },
        document_number: "۵۵۲",
        title: "تسک گردش کار",
        document_type: "task",
        received_at: "2026-11-17T11:45:00+03:30",
        cartable_action: "information",
        status: "done",
        external_reference: "bizagi:1003",
        external_url: null,
    },
];
const ATTENDANCE_RECORDS = [
    {
        employee_identifier: "۱۰۰۱",
        date: "2026-11-19",
        entry_at: "2026-11-19T08:02:00+03:30",
        exit_at: "2026-11-19T16:58:00+03:30",
        worked_minutes: 480,
    },
    {
        employee_identifier: "۱۰۰۱",
        date: "2026-11-18",
        entry_at: "2026-11-18T08:25:00+03:30",
        exit_at: "2026-11-18T16:00:00+03:30",
        worked_minutes: 455,
    },
    {
        employee_identifier: "۱۰۰۱",
        date: "2026-11-17",
        entry_at: null,
        exit_at: null,
        worked_minutes: null,
    },
];
const NOTIFICATIONS = [
    {
        id: "n1",
        type: "questionnaire.submitted",
        title: "پرسشنامهٔ جدید ثبت شد",
        body: "پرسشنامهٔ «نمونهٔ کارمند» برای بررسی ارسال شد.",
        data: { resource: { type: "questionnaire", id: "7" } },
        read_at: null,
        created_at: "2026-11-19T12:00:00+03:30",
    },
    {
        id: "n2",
        type: "board-meeting.summary",
        title: "خلاصهٔ جلسه آماده است",
        body: null,
        data: { resource: { type: "board-meeting", id: "3", action: "review-summary" } },
        read_at: "2026-11-18T10:00:00+03:30",
        created_at: "2026-11-18T09:00:00+03:30",
    },
    {
        id: "n3",
        type: "export.bundle",
        title: "بستهٔ خروجی آمادهٔ دانلود است",
        body: "بستهٔ خروجی جلسات ساخته شد و ۲۴ ساعت در دسترس است.",
        data: { resource: { type: "export-bundle", id: "token-abc", action: "download" } },
        read_at: "2026-11-17T18:00:00+03:30",
        created_at: "2026-11-17T17:00:00+03:30",
    },
];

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

/** The AI registry (Settings → AI): two providers, three models, two agents. */
const AI_MODELS_LOCAL = [
    {
        provider_name: "local",
        model_name: "gpt-oss:20b",
        label: null,
        display_label: "gpt-oss:20b",
        capabilities: ["text", "structured-output"],
        is_active: true,
    },
    {
        provider_name: "local",
        model_name: "qwen3:8b",
        label: "کیوئن ۸ میلیارد",
        display_label: "کیوئن ۸ میلیارد",
        capabilities: ["text", "embeddings"],
        is_active: false,
    },
];
const AI_MODELS_OPENROUTER = [
    {
        provider_name: "openrouter",
        model_name: "anthropic/claude-sonnet-4",
        label: "کلاد سونت",
        display_label: "کلاد سونت",
        capabilities: ["text", "vision", "structured-output", "transcription"],
        is_active: true,
    },
];
const AI_PROVIDERS = [
    {
        name: "local",
        driver: "ollama",
        base_url: null,
        has_api_key: false,
        headers: null,
        is_active: true,
        is_default: true,
        models: AI_MODELS_LOCAL,
    },
    {
        name: "openrouter",
        driver: "openrouter",
        base_url: "https://openrouter.ai/api/v1",
        has_api_key: true,
        headers: null,
        is_active: false,
        is_default: false,
        models: AI_MODELS_OPENROUTER,
    },
    {
        // A hosted driver with no stored key: the one row that must wear the
        // «کلید ندارد» warning badge (the keyless Ollama row must not).
        name: "anthropic",
        driver: "anthropic",
        base_url: null,
        has_api_key: false,
        headers: null,
        is_active: true,
        is_default: false,
        models: [],
    },
];
const AI_AGENTS = [
    {
        key: "board-meeting.summary",
        label: "خلاصهٔ جلسات هیئت مدیره",
        agent_class: "App\\Domains\\BoardMeetings\\Agents\\SummaryAgent",
        is_bound: true,
        provider: "local",
        model: "gpt-oss:20b",
        settings: null,
    },
    {
        key: "tagging.consolidate",
        label: null,
        agent_class: "App\\Domains\\Tags\\Agents\\ConsolidateAgent",
        is_bound: false,
        provider: null,
        model: null,
        settings: null,
    },
];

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

/** CV bank records — three workflow states so badges and actions all render. */
const CV_REVIEWER = {
    id: 2,
    name: "نمونهٔ بررسی‌گر",
    role: "مدیر سیستم",
    employee: {
        id: 2,
        first_name: "نمونهٔ",
        last_name: "بررسی‌گر",
        personnel_code: "۱۰۰۲",
    },
};

const CVS = [
    {
        id: 1,
        uuid: "11111111-1111-4111-8111-111111111111",
        status: "draft",
        version: 1,
        first_name: "سارا",
        last_name: "محمدی",
        email: null,
        mobile: "09121234567",
        personal_info: null,
        contact_info: null,
        education: null,
        work_experience: null,
        skills: null,
        training: null,
        additional_info: null,
        mobile_verified: true,
        email_verified: false,
        documents: [],
        resume_document: null,
        questionnaire: null,
        reviewer: null,
        lifecycle: [],
        capabilities: { approve: false, reject: false, create_questionnaire: false },
        created_at: "2026-11-01T08:00:00Z",
        updated_at: "2026-11-01T08:00:00Z",
    },
    {
        id: 2,
        uuid: "22222222-2222-4222-8222-222222222222",
        status: "submitted",
        version: 3,
        first_name: "حسین",
        last_name: "عزتی",
        email: "hossein@example.com",
        mobile: "09121234568",
        personal_info: {
            gender: "male",
            birth_date: "1370-05-12",
            marital_status: "married",
            military_status: {
                status: "done",
                organization: "",
                from: "",
                to: "",
                reason: "",
            },
            id_number: "1234567890",
            birth_place: "تهران",
            birth_certificate_number: "12345",
        },
        contact_info: {
            phone: "",
            emergency_phone: "",
            address: {
                postal_code: "",
                province: "تهران",
                city: "تهران",
                neighborhood: "",
            },
        },
        education: null,
        work_experience: null,
        skills: null,
        training: null,
        additional_info: {
            hobbies: "کوهنوردی",
            references: [],
            strengths_and_improvements: "",
            physical_condition: "",
            disability_type: "",
        },
        mobile_verified: true,
        email_verified: true,
        documents: [],
        resume_document: null,
        questionnaire: null,
        reviewer: null,
        lifecycle: [
            {
                event: "submitted",
                version: 2,
                at: "2026-11-10T10:00:00Z",
            },
            {
                event: "submitted",
                version: 3,
                at: "2026-11-15T10:00:00Z",
                by_user: CV_REVIEWER,
            },
        ],
        capabilities: { approve: true, reject: true, create_questionnaire: true },
        created_at: "2026-11-01T08:00:00Z",
        updated_at: "2026-11-15T10:00:00Z",
    },
    {
        id: 3,
        uuid: "33333333-3333-4333-8333-333333333333",
        status: "approved",
        version: 2,
        first_name: "الهه",
        last_name: "نوری",
        email: "elahe@example.com",
        mobile: "09121234569",
        personal_info: null,
        contact_info: null,
        education: null,
        work_experience: null,
        skills: null,
        training: null,
        additional_info: null,
        mobile_verified: true,
        email_verified: true,
        documents: [],
        resume_document: null,
        questionnaire: { uuid: "44444444-4444-4444-8444-444444444444", status: "draft" },
        reviewer: CV_REVIEWER,
        lifecycle: [
            { event: "submitted", version: 1, at: "2026-11-05T09:00:00Z" },
            {
                event: "approved",
                version: 2,
                at: "2026-11-08T09:00:00Z",
                by_user: CV_REVIEWER,
            },
        ],
        capabilities: { approve: false, reject: false, create_questionnaire: false },
        created_at: "2026-11-05T09:00:00Z",
        updated_at: "2026-11-08T09:00:00Z",
    },
];

/** GET stubs keyed by path (query string stripped). */
const STUBS = {
    "/api/auth/me": () => ({ data: USER }),
    "/api/auth/me/authorization": () => ({
        data: { role: USER.active_role, permissions: {} },
    }),
    "/api/form-options": () => ({ data: {} }),
    "/api/notifications": () => ({
        data: NOTIFICATIONS,
        meta: {
            current_page: 1,
            last_page: 1,
            per_page: 10,
            total: NOTIFICATIONS.length,
        },
    }),
    "/api/notifications/unread-count": () => ({ data: { count: 1 } }),
    "/api/reports/unified-inbox": () => ({
        data: INBOX_ITEMS,
        meta: {
            current_page: 1,
            last_page: 1,
            per_page: 10,
            total: INBOX_ITEMS.length,
        },
        report: "unified-inbox",
        generated_at: new Date().toISOString(),
        sources: { automation: "success", rahkaran: "success", bizagi: "success" },
        metadata: {},
        warnings: [{ source: "bizagi", code: "partial" }],
    }),
    "/api/reports/attendance": () => ({
        data: ATTENDANCE_RECORDS,
        meta: {
            current_page: 1,
            last_page: 1,
            per_page: 10,
            total: ATTENDANCE_RECORDS.length,
        },
        report: "attendance",
        generated_at: new Date().toISOString(),
        freshness: "live",
        metadata: {},
        warnings: [],
    }),
    "/api/imports/entities": () => ({
        data: [
            { entity: "employees", label: "کارمندان", kind: "tabular" },
            {
                entity: "board-meetings",
                label: "جلسات هیئت مدیره",
                kind: "document",
                max_files: 50,
            },
        ],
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
    "/api/cv/bank": () => ({
        data: CVS,
        meta: { current_page: 1, last_page: 1, per_page: 10, total: CVS.length },
    }),
    "/api/ai/providers": () => ({
        data: AI_PROVIDERS,
        meta: { current_page: 1, last_page: 1, per_page: 15, total: AI_PROVIDERS.length },
    }),
    "/api/ai/agents": () => ({
        data: AI_AGENTS,
        meta: { current_page: 1, last_page: 1, per_page: 15, total: AI_AGENTS.length },
    }),
    "/api/ai/models": () => ({
        data: [...AI_MODELS_LOCAL, ...AI_MODELS_OPENROUTER],
        meta: {
            current_page: 1,
            last_page: 1,
            per_page: 15,
            total: AI_MODELS_LOCAL.length + AI_MODELS_OPENROUTER.length,
        },
    }),
};

/** Regex GET stubs, checked after the exact table (most specific first). */
const PATTERN_STUBS = [
    [
        /^\/api\/cv\/bank\/(\d+)$/,
        () => ({ data: CVS[1] }),
    ],
    // The CV form page's access gate: the record exists, so the gate opens
    // (grant-less view is enough for the DOM check).
    [
        /^\/api\/cv\/([0-9a-f-]{36})\/exists$/,
        () => ({ data: { exists: true } }),
    ],
    // The access gate's OTP round-trip: any code is accepted.
    [
        /^\/api\/cv\/([0-9a-f-]{36})\/request-access$/,
        () => ({ uuid: "ok", message: "کد تأیید ارسال شد.", expires_in: 300, code_sent: true }),
    ],
    [
        /^\/api\/cv\/([0-9a-f-]{36})\/verify-access-otp$/,
        () => ({
            access_token: "preview-grant-token",
            expires_in: 3600,
            message: "دسترسی تأیید شد.",
        }),
    ],
    // The form page's own record fetch (publicApi, grant header ignored).
    [
        /^\/api\/cv\/([0-9a-f-]{36})$/,
        (match) => {
            const uuid = match[1];
            const cv = CVS.find((c) => c.uuid === uuid) ?? CVS[1];
            return { data: { ...cv, status: "draft" } };
        },
    ],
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
