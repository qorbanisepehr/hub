/**
 * Persian dictionary — the `notifications` section, verbatim from the
 * former single-file fa.ts. House rules live in ./index.ts.
 */
export const notifications = {
    title: "اعلان‌ها",
    unit: "اعلان",
    description: "رویدادهای مربوط به شما",
    fields: {
        status: "وضعیت",
        notification: "اعلان",
        date: "تاریخ",
    },
    unread: "خوانده‌نشده",
    read: "خوانده‌شده",
    filterUnread: "فقط خوانده‌نشده",
    filterRead: "فقط خوانده‌شده",
    readStatus: "وضعیت خواندن",
    open: "باز کردن",
    markRead: "علامت‌گذاری به‌عنوان خوانده‌شده",
    downloadBundle: "دانلود بسته",
    bundleGone: "این بسته دیگر در دسترس نیست.",
    bundleRetention: "بسته‌ها ۲۴ ساعت نگه‌داری می‌شوند؛ لطفاً دوباره بسازید.",
    readAll: "خواندن همه",
    deleteRead: "حذف خوانده‌شده‌ها",
    reload: "بازخوانی",
    empty: "اعلانی برای نمایش وجود ندارد",
    view: "مشاهده",
    deleteReadTitle: "حذف اعلان‌های خوانده‌شده",
    deleteReadDescription: "این عمل قابل بازگشت نیست.",
    deleteReadBody:
        "همه اعلان‌های خوانده‌شده برای همیشه حذف می‌شوند؛ اعلان‌های خوانده‌نشده باقی می‌مانند.",
    deleteReadNone: "اعلان خوانده‌شده‌ای برای حذف نبود.",
    deleteReadDone: "{count} اعلان خوانده‌شده حذف شد.",
    deleteReadFailed: "حذف اعلان‌های خوانده‌شده انجام نشد.",
    bell: {
        titleWithUnread: "اعلان‌ها ({count} خوانده‌نشده)",
        badgeMax: "۹۹+",
        newCount: "{count} جدید",
        marking: "در حال ثبت…",
        empty: "اعلانی ندارید",
        viewAll: "مشاهده همه",
        continue: "ادامه",
    },
} as const;
