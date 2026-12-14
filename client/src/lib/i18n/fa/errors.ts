/**
 * Persian dictionary — the `errors` section, verbatim from the
 * former single-file fa.ts. House rules live in ./index.ts.
 */
export const errors = {
    forbiddenTitle: "دسترسی غیرمجاز",
    forbiddenDescription:
        "شما مجوز کافی برای مشاهده این صفحه را ندارید. در صورت نیاز با مدیر سامانه تماس بگیرید.",
    notFoundTitle: "صفحه یافت نشد",
    notFoundDescription:
        "آدرس وارد شده صحیح نیست یا صفحه مورد نظر حذف شده است.",
    serverTitle: "خطای سرور",
    serverDescription:
        "خطایی در سرور رخ داده است. لطفاً بعداً دوباره تلاش کنید.",
    unknownTitle: "خطای ناشناخته",
    unknownDescription: "خطایی رخ داده است. لطفاً بعداً دوباره تلاش کنید.",
    loadTitle: "خطا در بارگذاری اطلاعات",
    uiTitle: "خطای غیرمنتظره در رابط کاربری",
    forbiddenAction: "شما مجوز این عملیات را ندارید",
    serverToast: "خطای سرور. لطفاً بعداً دوباره تلاش کنید.",
    networkToast: "خطای شبکه. اتصال اینترنت خود را بررسی کنید.",
} as const;
