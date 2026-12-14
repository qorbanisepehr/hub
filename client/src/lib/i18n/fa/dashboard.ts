/**
 * Persian dictionary — the `dashboard` section, verbatim from the
 * former single-file fa.ts. House rules live in ./index.ts.
 */
export const dashboard = {
    welcome: "خوش آمدید، {name}",
    pleaseLogin: "لطفاً وارد شوید",
    all: "همه",
    allItems: "همه اقلام",
    cartableLoadError: "دریافت اقلام ناموفق بود",
    cartableEmptyForSource: "قلمی از این سامانه یافت نشد",
    pager: "صفحه {page} از {total}",
    previousPage: "صفحه قبل",
    nextPage: "صفحه بعد",
    fullReport: "گزارش کامل",
    nav: {
        employees: "کارمندان",
        users: "کاربران",
        roles: "نقش‌ها",
        rolesList: "فهرست نقش‌ها",
        orgChart: "نقشه سازمانی",
        cvBank: "بانک رزومه",
        questionnaires: "پرسشنامه‌ها",
        settings: "تنظیمات",
        branding: "برندینگ",
        permissions: "مجوزها",
        formOptions: "گزینه‌های فرم",
        imports: "ورود اطلاعات",
        tags: "برچسب‌ها",
        ai: "هوش مصنوعی",
        exportTemplates: "قالب خروجی",
        auditLog: "لاگ فعالیت",
        attendance: "حضور و غیاب",
        cartable: "کارتابل",
        boardMeetings: "جلسات هیئت مدیره",
    },
} as const;
