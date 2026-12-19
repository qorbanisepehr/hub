import IconApps from "@tabler/icons-react/icons/IconApps";
import IconBell from "@tabler/icons-react/icons/IconBell";
import IconBrain from "@tabler/icons-react/icons/IconBrain";
import IconBuildingBank from "@tabler/icons-react/icons/IconBuildingBank";
import IconChartBar from "@tabler/icons-react/icons/IconChartBar";
import IconClipboardList from "@tabler/icons-react/icons/IconClipboardList";
import IconDatabase from "@tabler/icons-react/icons/IconDatabase";
import IconDeviceMobileCheck from "@tabler/icons-react/icons/IconDeviceMobileCheck";
import IconFileText from "@tabler/icons-react/icons/IconFileText";
import IconFolderOpen from "@tabler/icons-react/icons/IconFolderOpen";
import IconHeadset from "@tabler/icons-react/icons/IconHeadset";
import IconHistory from "@tabler/icons-react/icons/IconHistory";
import IconInbox from "@tabler/icons-react/icons/IconInbox";
import IconMail from "@tabler/icons-react/icons/IconMail";
import IconPalette from "@tabler/icons-react/icons/IconPalette";
import IconQrcode from "@tabler/icons-react/icons/IconQrcode";
import IconRobot from "@tabler/icons-react/icons/IconRobot";
import IconSearch from "@tabler/icons-react/icons/IconSearch";
import IconShieldCheck from "@tabler/icons-react/icons/IconShieldCheck";
import IconSitemap from "@tabler/icons-react/icons/IconSitemap";
import IconSparkles from "@tabler/icons-react/icons/IconSparkles";
import IconTags from "@tabler/icons-react/icons/IconTags";
import IconTarget from "@tabler/icons-react/icons/IconTarget";
import IconUserCheck from "@tabler/icons-react/icons/IconUserCheck";
import IconUsers from "@tabler/icons-react/icons/IconUsers";
import IconSchema from "@tabler/icons-react/icons/IconSchema";
import IconTopologyStar from "@tabler/icons-react/icons/IconTopologyStar";

import { t } from "@/lib/i18n";

type Icon = typeof IconApps;

/**
 * Content for the public home page. Everything the sections render lives here
 * so copy reviews never touch component markup. All numbers inside the
 * illustrative product mockups are sample data, not live metrics.
 *
 * Copy (titles, captions, chips, badges, points) comes from the typed
 * dictionary under `home.*`. The mockups' sample rows — names, dates, times,
 * numbers, log lines, chat bubbles — stay here as data: they illustrate the
 * product, they are not interface copy. Their status/action words carry
 * stable keys rendered through the dictionary, mirroring how the real app
 * labels the same states.
 */

export type JourneyStep = {
    no: string;
    icon: Icon;
    title: string;
    caption: string;
};

export const JOURNEY_STEPS: JourneyStep[] = [
    {
        no: "۰۱",
        icon: IconDeviceMobileCheck,
        title: t("home.journey.otp.title"),
        caption: t("home.journey.otp.caption"),
    },
    {
        no: "۰۲",
        icon: IconFileText,
        title: t("home.journey.resume.title"),
        caption: t("home.journey.resume.caption"),
    },
    {
        no: "۰۳",
        icon: IconDatabase,
        title: t("home.journey.resumeBank.title"),
        caption: t("home.journey.resumeBank.caption"),
    },
    {
        no: "۰۴",
        icon: IconClipboardList,
        title: t("home.journey.questionnaire.title"),
        caption: t("home.journey.questionnaire.caption"),
    },
    {
        no: "۰۵",
        icon: IconUsers,
        title: t("home.journey.interview.title"),
        caption: t("home.journey.interview.caption"),
    },
    {
        no: "۰۶",
        icon: IconUserCheck,
        title: t("home.journey.employeeFile.title"),
        caption: t("home.journey.employeeFile.caption"),
    },
    {
        no: "۰۷",
        icon: IconChartBar,
        title: t("home.journey.fileDashboard.title"),
        caption: t("home.journey.fileDashboard.caption"),
    },
];

export type Pillar = {
    /** Persian numeral watermark, e.g. "۰۱". */
    no: string;
    icon: Icon;
    title: string;
    /** One punchy line under the title. */
    headline: string;
    desc: string;
    /** Sub-features riding on this pillar, shown as chips. */
    chips: string[];
    /** In-page anchor of the section that details this pillar. */
    href: string;
    hrefLabel: string;
};

/**
 * The three load-bearing pillars of the product — the boldest statement of
 * the page. Everything else (personnel files, documents, meetings, ...) is
 * framed as a subsystem riding on one of these.
 */
export const PILLARS: Pillar[] = [
    {
        no: "۰۱",
        icon: IconTopologyStar,
        title: t("home.pillars.hub.title"),
        headline: t("home.pillars.hub.headline"),
        desc: t("home.pillars.hub.desc"),
        chips: [
            t("home.sources.automation"),
            t("home.sources.rahkaran"),
            t("home.sources.bizagi"),
            t("home.pillars.hub.chipSync"),
        ],
        href: "#integrations",
        hrefLabel: t("home.pillars.hub.hrefLabel"),
    },
    {
        no: "۰۲",
        icon: IconInbox,
        title: t("home.pillars.cartable.title"),
        headline: t("home.pillars.cartable.headline"),
        desc: t("home.pillars.cartable.desc"),
        chips: [
            t("home.pillars.cartable.chipLetters"),
            t("home.pillars.cartable.chipStatus"),
            t("home.pillars.cartable.chipAttendance"),
        ],
        href: "#reporting",
        hrefLabel: t("home.pillars.cartable.hrefLabel"),
    },
    {
        no: "۰۳",
        icon: IconBrain,
        title: t("home.pillars.ai.title"),
        headline: t("home.pillars.ai.headline"),
        desc: t("home.pillars.ai.desc"),
        chips: [
            t("home.pillars.ai.chipSmartSummary"),
            t("home.pillars.ai.chipProviderChoice"),
            t("home.pillars.ai.chipLocal"),
        ],
        href: "#ai",
        hrefLabel: t("home.pillars.ai.hrefLabel"),
    },
];

export type FlowStage = {
    /** Where the node sits in the flow; core stages mirror the pillars. */
    kind: "input" | "core" | "output";
    /** Badge label; core stages carry their pillar number. */
    badge: string;
    icon: Icon;
    title: string;
    desc: string;
};

/**
 * The stages of the data flowchart: the organization's existing software
 * feeds the hub (pillar 01), actions land in the integrated worktop
 * (pillar 02), the AI layer turns them into decisions (pillar 03), and the
 * decision closes the loop.
 */
export const FLOW_STAGES: FlowStage[] = [
    {
        kind: "input",
        badge: t("home.flow.inputBadge"),
        icon: IconApps,
        title: t("home.flow.input.title"),
        desc: t("home.flow.input.desc"),
    },
    {
        kind: "core",
        badge: t("home.flow.coreBadge", { n: "۰۱" }),
        icon: IconTopologyStar,
        title: t("home.flow.hub.title"),
        desc: t("home.flow.hub.desc"),
    },
    {
        kind: "core",
        badge: t("home.flow.coreBadge", { n: "۰۲" }),
        icon: IconInbox,
        title: t("home.flow.cartable.title"),
        desc: t("home.flow.cartable.desc"),
    },
    {
        kind: "core",
        badge: t("home.flow.coreBadge", { n: "۰۳" }),
        icon: IconBrain,
        title: t("home.flow.ai.title"),
        desc: t("home.flow.ai.desc"),
    },
    {
        kind: "output",
        badge: t("home.flow.outputBadge"),
        icon: IconTarget,
        title: t("home.flow.output.title"),
        desc: t("home.flow.output.desc"),
    },
];

/** Closing note under the flowchart. */
export const FLOW_NOTE = t("home.flow.note");

/** Attendance statuses of the mock report, keyed like the real feature's. */
export type AttendanceStatus = "full" | "late" | "absent";

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
    full: t("home.reporting.attendanceStatus.full"),
    late: t("home.reporting.attendanceStatus.late"),
    absent: t("home.reporting.attendanceStatus.absent"),
};

export type AttendanceRow = {
    name: string;
    date: string;
    in: string;
    out: string;
    status: AttendanceStatus;
};

export const ATTENDANCE_ROWS: AttendanceRow[] = [
    { name: "سارا محمدی", date: "۱۴۰۵/۰۸/۱۸", in: "۰۸:۵۲", out: "۱۷:۱۰", status: "full" },
    { name: "حسین عزتی", date: "۱۴۰۵/۰۸/۱۸", in: "۰۹:۲۴", out: "۱۷:۰۵", status: "late" },
    { name: "الهه نوری", date: "۱۴۰۵/۰۸/۱۸", in: "—", out: "—", status: "absent" },
    { name: "بهار صمیمی", date: "۱۴۰۵/۰۸/۱۸", in: "۰۸:۴۷", out: "۱۶:۵۸", status: "full" },
];

/** Cartable actions/statuses of the mock inbox, keyed like the real feature's. */
export type CartableAction = "actionRequired" | "signature" | "information";
export type CartableStatus = "unseen" | "seen" | "done";

export const CARTABLE_ACTION_LABELS: Record<CartableAction, string> = {
    actionRequired: t("home.reporting.cartableAction.actionRequired"),
    signature: t("home.reporting.cartableAction.signature"),
    information: t("home.reporting.cartableAction.information"),
};

export const CARTABLE_STATUS_LABELS: Record<CartableStatus, string> = {
    unseen: t("home.reporting.cartableStatus.unseen"),
    seen: t("home.reporting.cartableStatus.seen"),
    done: t("home.reporting.cartableStatus.done"),
};

export type InboxRow = {
    title: string;
    source: string;
    action: CartableAction;
    status: CartableStatus;
};

export const INBOX_ROWS: InboxRow[] = [
    {
        title: "نامهٔ ادارهٔ امور مالی",
        source: t("home.sources.automation"),
        action: "actionRequired",
        status: "unseen",
    },
    {
        title: "فرم ارزیابی عملکرد",
        source: t("home.sources.rahkaran"),
        action: "signature",
        status: "seen",
    },
    {
        title: "پیگیری قرارداد پیمانکاری",
        source: t("home.sources.bizagi"),
        action: "information",
        status: "done",
    },
];

/** Provider labels mirror the AI settings dialog (client/src/features/ai/types.ts). */
export const AI_PROVIDERS = [
    t("home.ai.providerLocal"),
    t("home.ai.providerOpenAiCompatible"),
    "OpenAI",
    "Anthropic",
    "Gemini",
    "OpenRouter",
] as const;

export const AI_ACTIVE_PROVIDER = t("home.ai.providerLocal");
export const AI_ACTIVE_MODEL = "qwen2.5:7b";

/** Capability chips mirror the model capability vocabulary in the AI settings. */
export const AI_CAPABILITIES = [
    t("home.ai.capabilities.text"),
    t("home.ai.capabilities.structured"),
    t("home.ai.capabilities.embedding"),
    t("home.ai.capabilities.image"),
    t("home.ai.capabilities.transcription"),
] as const;

/** The agent-run mockup's sample chat exchange. */
export const AI_AGENT_CHAT = {
    prompt: "خلاصهٔ جلسهٔ ۱۴۰۵/۰۸/۲۱ را بساز.",
    response:
        "خلاصهٔ مدیریتی و ۵ مصوبه از صورت‌جلسه استخراج شد؛ برای بازبینی و تأیید آماده است.",
} as const;

export const MEETING_SUMMARY_POINTS = [
    "سقف جذب واحد فنی برای پاییز مصوب شد؛ اولویت با جایگاه‌های ارشد است.",
    "بودجهٔ آموزش ۱۴۰۵ بین واحدها بازتوزیع شد؛ گزارش در جلسهٔ بعد ارائه می‌شود.",
];

export const MEETING_DECISIONS = [
    "مصوبهٔ ۱ — آغاز فرآیند جذب دو نفر کارشناس منابع انسانی",
    "مصوبهٔ ۲ — تمدید قرارداد پشتیبانی سامانهٔ اتوماسیون اداری",
];

export const MEETING_STEPS = [
    t("home.meetings.steps.convene"),
    t("home.meetings.steps.agenda"),
    t("home.meetings.steps.held"),
    t("home.meetings.steps.decisions"),
    t("home.meetings.steps.smartSummary"),
] as const;

export const IMPORT_STATS = {
    total: "۲٬۷۴۰",
    importable: "۲٬۶۳۱",
    rejected: "۱۰۹",
    done: "۲٬۲۸۹",
    percent: 87,
    percentLabel: "۸۷٪",
};

export const IMPORT_LOG = [
    "صورت‌جلسهٔ ۱۴۰۵/۰۸/۰۷.pdf ← جلسهٔ هیئت‌مدیرهٔ ۱۳",
    "پیوست صورت‌جلسهٔ ۱۴۰۵۰۸۲۱.docx ← جلسهٔ هیئت‌مدیرهٔ ۱۳",
] as const;

export const IMPORT_LOG_RUNNING = "مصوبهٔ تمدید قرارداد.pdf";

export type IntegrationSource = {
    name: string;
    icon: Icon;
    records: string;
    lastSync: string;
};

export const INTEGRATION_SOURCES: IntegrationSource[] = [
    {
        name: t("home.sources.automation"),
        icon: IconMail,
        records: "۲۱ رکورد",
        lastSync: "امروز، ۰۹:۳۰",
    },
    {
        name: t("home.sources.rahkaran"),
        icon: IconBuildingBank,
        records: "۱۹ رکورد",
        lastSync: "امروز، ۰۹:۳۰",
    },
    {
        name: t("home.sources.bizagi"),
        icon: IconSchema,
        records: "۹ رکورد",
        lastSync: "دیروز، ۱۸:۱۲",
    },
];

export const INTEGRATION_EVENTS = [
    "نامهٔ جدید از اتوماسیون اداری دریافت شد",
    "همگام‌سازی راهکاران کامل شد",
    "۴ سند از بیزاجی به‌روزرسانی شد",
] as const;

export type Capability = {
    icon: Icon;
    title: string;
    desc: string;
};

export const CAPABILITIES: Capability[] = [
    {
        icon: IconDatabase,
        title: t("home.capabilities.resumeBank.title"),
        desc: t("home.capabilities.resumeBank.desc"),
    },
    {
        icon: IconClipboardList,
        title: t("home.capabilities.hiringQuestionnaire.title"),
        desc: t("home.capabilities.hiringQuestionnaire.desc"),
    },
    {
        icon: IconUserCheck,
        title: t("home.capabilities.employee360.title"),
        desc: t("home.capabilities.employee360.desc"),
    },
    {
        icon: IconFolderOpen,
        title: t("home.capabilities.documents.title"),
        desc: t("home.capabilities.documents.desc"),
    },
    {
        icon: IconSitemap,
        title: t("home.capabilities.orgChart.title"),
        desc: t("home.capabilities.orgChart.desc"),
    },
    {
        icon: IconShieldCheck,
        title: t("home.capabilities.accessControl.title"),
        desc: t("home.capabilities.accessControl.desc"),
    },
    {
        icon: IconBell,
        title: t("home.capabilities.notifications.title"),
        desc: t("home.capabilities.notifications.desc"),
    },
    {
        icon: IconHistory,
        title: t("home.capabilities.audit.title"),
        desc: t("home.capabilities.audit.desc"),
    },
    {
        icon: IconPalette,
        title: t("home.capabilities.branding.title"),
        desc: t("home.capabilities.branding.desc"),
    },
    {
        icon: IconTags,
        title: t("home.capabilities.tags.title"),
        desc: t("home.capabilities.tags.desc"),
    },
    {
        icon: IconQrcode,
        title: t("home.capabilities.qrContinue.title"),
        desc: t("home.capabilities.qrContinue.desc"),
    },
    {
        icon: IconSearch,
        title: t("home.capabilities.advancedSearch.title"),
        desc: t("home.capabilities.advancedSearch.desc"),
    },
];

export type RoadmapItem = {
    icon: Icon;
    title: string;
    desc: string;
};

export const ROADMAP_ITEMS: RoadmapItem[] = [
    {
        icon: IconHeadset,
        title: t("home.roadmap.transcription.title"),
        desc: t("home.roadmap.transcription.desc"),
    },
    {
        icon: IconRobot,
        title: t("home.roadmap.agents.title"),
        desc: t("home.roadmap.agents.desc"),
    },
    {
        icon: IconSparkles,
        title: t("home.roadmap.suggestions.title"),
        desc: t("home.roadmap.suggestions.desc"),
    },
];

export type SectionPoint = {
    title: string;
    desc: string;
};

export const REPORTING_POINTS: SectionPoint[] = [
    {
        title: t("home.reporting.points.sync.title"),
        desc: t("home.reporting.points.sync.desc"),
    },
    {
        title: t("home.reporting.points.freshness.title"),
        desc: t("home.reporting.points.freshness.desc"),
    },
    {
        title: t("home.reporting.points.cartable.title"),
        desc: t("home.reporting.points.cartable.desc"),
    },
];

export const AI_POINTS: SectionPoint[] = [
    {
        title: t("home.ai.points.local.title"),
        desc: t("home.ai.points.local.desc"),
    },
    {
        title: t("home.ai.points.perAgent.title"),
        desc: t("home.ai.points.perAgent.desc"),
    },
    {
        title: t("home.ai.points.traceable.title"),
        desc: t("home.ai.points.traceable.desc"),
    },
];

export const MEETING_POINTS: SectionPoint[] = [
    {
        title: t("home.meetings.points.templates.title"),
        desc: t("home.meetings.points.templates.desc"),
    },
    {
        title: t("home.meetings.points.aiSummary.title"),
        desc: t("home.meetings.points.aiSummary.desc"),
    },
    {
        title: t("home.meetings.points.apply.title"),
        desc: t("home.meetings.points.apply.desc"),
    },
];

export const IMPORT_POINTS: SectionPoint[] = [
    {
        title: t("home.imports.points.zipCap.title"),
        desc: t("home.imports.points.zipCap.desc"),
    },
    {
        title: t("home.imports.points.realtime.title"),
        desc: t("home.imports.points.realtime.desc"),
    },
    {
        title: t("home.imports.points.rejectedReport.title"),
        desc: t("home.imports.points.rejectedReport.desc"),
    },
];

export const INTEGRATION_POINTS: SectionPoint[] = [
    {
        title: t("home.integrations.points.connected.title"),
        desc: t("home.integrations.points.connected.desc"),
    },
    {
        title: t("home.integrations.points.tracked.title"),
        desc: t("home.integrations.points.tracked.desc"),
    },
    {
        title: t("home.integrations.points.grows.title"),
        desc: t("home.integrations.points.grows.desc"),
    },
];

export type SubnavSection = {
    id: string;
    label: string;
};

export const SUBNAV_SECTIONS: SubnavSection[] = [
    { id: "pillars", label: t("home.subnav.pillars") },
    { id: "flow", label: t("home.subnav.flow") },
    { id: "reporting", label: t("home.subnav.reporting") },
    { id: "ai", label: t("home.subnav.ai") },
    { id: "integrations", label: t("home.subnav.integrations") },
    { id: "roadmap", label: t("home.subnav.roadmap") },
];
