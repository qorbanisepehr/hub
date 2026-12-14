/**
 * Persian dictionary — the `export` section, verbatim from the
 * former single-file fa.ts. House rules live in ./index.ts.
 */
export const exportSection = {
    formatXlsx: "اکسل (xlsx)",
    formatCsv: "CSV (سازگار با Excel)",
    appliedFilters: "فیلترهای اعمال‌شده",
    template: "دانلود قالب",
    download: "دریافت خروجی",
    success: "خروجی با موفقیت ایجاد شد.",
    failed: "خطا در ایجاد خروجی.",
    templateSuccess: "قالب خالی با موفقیت دانلود شد.",
    templateFailed: "خطا در دانلود قالب.",
    matchingRowsOnly: "خروجی فقط شامل ردیف‌های مطابق این فیلترها است.",
    calendar: "تقویم تاریخ‌ها",
    calendarPersian: "شمسی",
    calendarGregorian: "میلادی",
    calendarBoth: "هر دو",
    detailSheets: "ردیف‌های تکرارشونده در شیت جداگانه",
    detailSheetsHint:
        "بستگان، سوابق تحصیلی، حساب‌های بانکی و سوابق بیمه هر کارمند در شیتی جداگانه نوشته می‌شوند؛ ستون تعداد در لیست اصلی به آن شیت لینک می‌شود. فقط در خروجی اکسل اعمال می‌شود.",
    numbers: "اعداد",
    digitsLatin: "انگلیسی",
    digitsPersian: "فارسی",
    persianDigitsWarning:
        "اعداد فارسی در اکسل به‌عنوان متن شناخته می‌شوند و مرتب‌سازی/فیلتر عددی از کار می‌افتد.",
    fileFormat: "قالب فایل",
    documentFormatHint:
        "خروجی PDF و Word برای مطالعه انسانی است: سرستونها، تاریخ شمسی و اعداد فارسی همیشه اعمال میشوند و تعداد ردیفها محدود به سقف خروجی همزمان است؛ بیش از آن خطا میگیرید — فیلترها را دقیقتر کنید یا اکسل بگیرید.",
    columns: "ستون‌های خروجی",
    selectAll: "همه",
    selectNone: "هیچیک",
    noSelectionHint: "بدون انتخاب، همه ستون‌ها در خروجی قرار می‌گیرند.",
    loadingFields: "در حال بارگذاری فیلدها…",
    printMenu: {
        title: "چاپ و دریافت سند",
        error: "خطا در دریافت سند.",
        downloadPdf: "دانلود PDF",
        downloadWord: "دانلود Word",
    },
} as const;
