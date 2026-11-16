import {
    IconBell,
    IconBuildingBank,
    IconChartBar,
    IconClipboardList,
    IconDatabase,
    IconDeviceMobileCheck,
    IconFileText,
    IconFolderOpen,
    IconHeadset,
    IconHistory,
    IconMail,
    IconPalette,
    IconQrcode,
    IconRobot,
    IconSearch,
    IconShieldCheck,
    IconSitemap,
    IconSparkles,
    IconTags,
    IconUserCheck,
    IconUsers,
    IconSchema,
    type Icon,
} from "@tabler/icons-react";

/**
 * Content for the public home page. Everything the sections render lives here
 * so copy reviews never touch component markup. All numbers inside the
 * illustrative product mockups are sample data, not live metrics.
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
        title: "ورود با OTP",
        caption: "موبایل + رمز یکبارمصرف؛ بدون ساخت حساب",
    },
    {
        no: "۰۲",
        icon: IconFileText,
        title: "رزومه",
        caption: "اطلاعات استاندارد متقاضی",
    },
    {
        no: "۰۳",
        icon: IconDatabase,
        title: "بانک رزومه",
        caption: "جستجو و فیلتر بین متقاضیان",
    },
    {
        no: "۰۴",
        icon: IconClipboardList,
        title: "پرسشنامه",
        caption: "تکمیل مرحله‌ای اطلاعات",
    },
    {
        no: "۰۵",
        icon: IconUsers,
        title: "مصاحبه و جذب",
        caption: "ارزیابی و انتخاب",
    },
    {
        no: "۰۶",
        icon: IconUserCheck,
        title: "پروندهٔ کارمند",
        caption: "پروندهٔ کامل منابع انسانی",
    },
    {
        no: "۰۷",
        icon: IconChartBar,
        title: "داشبورد پرونده",
        caption: "گزارش، مدرک و نواقص",
    },
];

export type AttendanceRow = {
    name: string;
    date: string;
    in: string;
    out: string;
    status: "کامل" | "تأخیر" | "غیبت";
};

export const ATTENDANCE_ROWS: AttendanceRow[] = [
    { name: "سارا محمدی", date: "۱۴۰۵/۰۸/۱۸", in: "۰۸:۵۲", out: "۱۷:۱۰", status: "کامل" },
    { name: "حسین عزتی", date: "۱۴۰۵/۰۸/۱۸", in: "۰۹:۲۴", out: "۱۷:۰۵", status: "تأخیر" },
    { name: "الهه نوری", date: "۱۴۰۵/۰۸/۱۸", in: "—", out: "—", status: "غیبت" },
    { name: "بهار صمیمی", date: "۱۴۰۵/۰۸/۱۸", in: "۰۸:۴۷", out: "۱۶:۵۸", status: "کامل" },
];

export type InboxRow = {
    title: string;
    source: string;
    action: "جهت اقدام" | "جهت امضا" | "جهت اطلاع";
    status: "دیده نشده" | "دیده شده" | "انجام شده";
};

export const INBOX_ROWS: InboxRow[] = [
    {
        title: "نامهٔ ادارهٔ امور مالی",
        source: "اتوماسیون اداری",
        action: "جهت اقدام",
        status: "دیده نشده",
    },
    {
        title: "فرم ارزیابی عملکرد",
        source: "راهکاران",
        action: "جهت امضا",
        status: "دیده شده",
    },
    {
        title: "پیگیری قرارداد پیمانکاری",
        source: "بیزاجی",
        action: "جهت اطلاع",
        status: "انجام شده",
    },
];

/** Provider labels mirror the AI settings dialog (client/src/features/ai/types.ts). */
export const AI_PROVIDERS = [
    "Ollama (محلی)",
    "سازگار با OpenAI",
    "OpenAI",
    "Anthropic",
    "Gemini",
    "OpenRouter",
] as const;

export const AI_ACTIVE_PROVIDER = "Ollama (محلی)";
export const AI_ACTIVE_MODEL = "qwen2.5:7b";

/** Capability chips mirror the model capability vocabulary in the AI settings. */
export const AI_CAPABILITIES = [
    "متن",
    "خروجی ساختاریافته",
    "برداری‌سازی",
    "تصویر",
    "رونویسی",
] as const;

export const MEETING_SUMMARY_POINTS = [
    "سقف جذب واحد فنی برای پاییز مصوب شد؛ اولویت با جایگاه‌های ارشد است.",
    "بودجهٔ آموزش ۱۴۰۵ بین واحدها بازتوزیع شد؛ گزارش در جلسهٔ بعد ارائه می‌شود.",
];

export const MEETING_DECISIONS = [
    "مصوبهٔ ۱ — آغاز فرآیند جذب دو نفر کارشناس منابع انسانی",
    "مصوبهٔ ۲ — تمدید قرارداد پشتیبانی سامانهٔ اتوماسیون اداری",
];

export const MEETING_STEPS = [
    "تشکیل",
    "دستور جلسه",
    "برگزار شد",
    "مصوبات",
    "خلاصهٔ هوشمند",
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
        name: "اتوماسیون اداری",
        icon: IconMail,
        records: "۲۱ رکورد",
        lastSync: "امروز، ۰۹:۳۰",
    },
    {
        name: "راهکاران",
        icon: IconBuildingBank,
        records: "۱۹ رکورد",
        lastSync: "امروز، ۰۹:۳۰",
    },
    {
        name: "بیزاجی",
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
        title: "بانک رزومه",
        desc: "جستجو، فیلتر و مقایسهٔ متقاضیان",
    },
    {
        icon: IconClipboardList,
        title: "پرسشنامهٔ استخدامی",
        desc: "فرم‌های مرحله‌ای با لینک عمومی",
    },
    {
        icon: IconUserCheck,
        title: "پروندهٔ کارمند ۳۶۰°",
        desc: "اطلاعات، سوابق و سمت سازمانی",
    },
    {
        icon: IconFolderOpen,
        title: "مدارک و مستندات",
        desc: "آپلود، تأیید و پیگیری وضعیت",
    },
    {
        icon: IconSitemap,
        title: "چارت سازمانی",
        desc: "ساختار، نقش‌ها و شرایط احراز سمت",
    },
    {
        icon: IconShieldCheck,
        title: "دسترسی کنترل‌شده",
        desc: "بر پایهٔ نقش، سمت و شرایط",
    },
    {
        icon: IconBell,
        title: "اعلان‌های هدفمند",
        desc: "رویدادها به‌موقع به دست افراد می‌رسد",
    },
    {
        icon: IconHistory,
        title: "ممیزی کامل تغییرات",
        desc: "هر تغییر ثبت و قابل پیگیری است",
    },
    {
        icon: IconPalette,
        title: "برندینگ و تم",
        desc: "رنگ، فونت و لوگوی سازمان شما",
    },
    {
        icon: IconTags,
        title: "مدیریت تگ‌ها",
        desc: "برچسب‌گذاری و دسته‌بندی آزاد",
    },
    {
        icon: IconQrcode,
        title: "ادامه با QR و لینک یکتا",
        desc: "فرم را از هر دستگاهی ادامه دهید",
    },
    {
        icon: IconSearch,
        title: "جستجوی پیشرفته",
        desc: "یافتن آنی پرونده‌ها و اسناد",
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
        title: "رونویسی خودکار جلسات",
        desc: "صوت جلسه به صورت‌جلسهٔ کامل تبدیل می‌شود؛ با همان قابلیت رونویسی که امروز بین مدل‌ها انتخاب می‌شود.",
    },
    {
        icon: IconRobot,
        title: "عامل‌های خودکارتر",
        desc: "گردش‌کارهای چندمرحله‌ای که بدون دخالت انسان اجرا می‌شوند؛ از کشف نواقص تا پیگیری اقدام‌ها.",
    },
    {
        icon: IconSparkles,
        title: "پیشنهادهای هوشمند",
        desc: "از یادآوری نقص مدرک تا مسیر ارتقای کارمند؛ مدل‌ها دادهٔ پرونده را می‌فهمند و پیشنهاد می‌دهند.",
    },
];

export type SectionPoint = {
    title: string;
    desc: string;
};

export const REPORTING_POINTS: SectionPoint[] = [
    {
        title: "همگام‌سازی با سیستم‌های موجود",
        desc: "حضور و غیاب و نامه‌ها از اتوماسیون، راهکاران و بیزاجی یک‌جا جمع می‌شوند.",
    },
    {
        title: "تازگی داده همیشه مشخص است",
        desc: "هر گزارش برچسب تازگی می‌گیرد: زنده، کش‌شده، اسنپ‌شات یا همگام‌شده.",
    },
    {
        title: "کارتابل یکپارچه",
        desc: "دیده‌نشده، دیده‌شده و انجام‌شده — همهٔ اقدام‌ها در یک فهرست.",
    },
];

export const AI_POINTS: SectionPoint[] = [
    {
        title: "داده‌ها می‌توانند محلی بمانند",
        desc: "با Ollama کل زنجیرهٔ هوش مصنوعی روی سرور خودتان اجرا می‌شود.",
    },
    {
        title: "هر عامل، پروایدر و مدل خودش",
        desc: "عامل‌ها را جداگانه به پروایدر و مدل دلخواه وصل کنید.",
    },
    {
        title: "هر اجرا قابل پیگیری است",
        desc: "ورودی، خروجی و وضعیت هر اجرای هوش مصنوعی ثبت می‌شود.",
    },
];

export const MEETING_POINTS: SectionPoint[] = [
    {
        title: "قالب‌ها و بخش‌های استاندارد",
        desc: "جلسه‌ها از قالب ساخته می‌شوند؛ مراحل و دستور جلسه از پیش تعریف‌شده است.",
    },
    {
        title: "خلاصهٔ مدیریتی با هوش مصنوعی",
        desc: "خلاصه و مصوبات جلسه با انتخاب پروایدر و مدل شما ساخته می‌شود.",
    },
    {
        title: "اعمال خلاصه با ردگیری کامل",
        desc: "خلاصهٔ تأییدشده روی جلسه اعمال می‌شود و تاریخچه‌اش می‌ماند.",
    },
];

export const IMPORT_POINTS: SectionPoint[] = [
    {
        title: "تا ۲ گیگابایت در هر بسته",
        desc: "بسته‌های ZIP اسناد با سقف بالا، برای سناریوی واقعی کارگزینی.",
    },
    {
        title: "پیشرفت لحظه‌ای روی کانال ریل‌تایم",
        desc: "درصد پیشرفت و نتیجهٔ هر فایل، همان لحظه روی صفحه جریان می‌یابد.",
    },
    {
        title: "گزارش دقیق ردشده‌ها",
        desc: "کل، قابل ورود، رد شده و ناموفق — با علت رد شدن هر فایل.",
    },
];

export const INTEGRATION_POINTS: SectionPoint[] = [
    {
        title: "متصل به سیستم‌های سازمان",
        desc: "اتوماسیون اداری، راهکاران و بیزاجی امروز به HrHub وصل هستند.",
    },
    {
        title: "هر تغییر، ثبت‌شده و قابل پیگیری",
        desc: "رویدادهای همگام‌سازی با جزئیات ثبت می‌شوند.",
    },
    {
        title: "همراه نیاز سازمان رشد می‌کند",
        desc: "HrHub نرم‌افزار آمادهٔ خریداری‌شده نیست؛ یکپارچه‌سازی‌های جدید اضافه می‌شوند.",
    },
];

export type SubnavSection = {
    id: string;
    label: string;
};

export const SUBNAV_SECTIONS: SubnavSection[] = [
    { id: "reporting", label: "گزارش‌ها" },
    { id: "ai", label: "هوش مصنوعی" },
    { id: "meetings", label: "جلسات هیئت‌مدیره" },
    { id: "imports", label: "ورود انبوه" },
    { id: "integrations", label: "یکپارچه‌سازی" },
    { id: "roadmap", label: "مسیر پیش‌رو" },
];
