/**
 * Persian dictionary — the `validation` section, verbatim from the
 * former single-file fa.ts. House rules live in ./index.ts.
 */
export const validation = {
    invalidField: "مقدار واردشده برای این فیلد معتبر نیست.",
    invalidValue: "مقدار واردشده معتبر نیست.",
    invalidFormat: "فرمت مقدار واردشده صحیح نیست.",
    fallback: "خطای اعتبارسنجی",
    /** Humanizes `files.N` indices in server validation messages. */
    fileShorthand: "فایل",
    docRequired: "«{label}» الزامی است و بارگذاری نشده است.",
    docFieldRequired:
        "«{label} — {field}» الزامی است و بارگذاری نشده است.",
    docMaxPages:
        "حداکثر {max} صفحه برای «{label} — {field}» مجاز است.",
    docMaxItems: "حداکثر {max} مورد برای «{label}» مجاز است.",
    /** Canonical client-side field rules (lib/field-rules.ts). */
    mobileRequired: "شماره موبایل الزامی است.",
    mobileInvalid: "شماره موبایل نامعتبر است (مثال: ۰۹۱۲۱۲۳۴۵۶۷).",
    landlineRequired: "تلفن ثابت الزامی است.",
    landlineFormat: "فرمت تلفن ثابت صحیح نیست.",
    max15: "حداکثر ۱۵ کاراکتر.",
    emergencyPhoneRequired: "تلفن اضطراری الزامی است.",
    emergencyPhoneInvalid:
        "شماره تماس اضطراری باید یک شماره موبایل یا تلفن ثابت معتبر باشد.",
    emailRequired: "ایمیل الزامی است.",
    emailFormat: "فرمت ایمیل صحیح نیست.",
    max255: "حداکثر ۲۵۵ کاراکتر.",
    idNumberRequired: "کد ملی الزامی است.",
    idNumberDigits: "کد ملی باید دقیقاً ۱۰ رقم باشد.",
    idNumberInvalid: "کد ملی معتبر نیست.",
    birthCertificateRequired: "شماره شناسنامه الزامی است.",
    birthCertificateDigits: "شماره شناسنامه باید فقط شامل اعداد باشد.",
    postalCodeRequired: "کد پستی الزامی است.",
    postalCodeDigits: "کد پستی باید دقیقاً ۱۰ رقم باشد.",
    max10: "حداکثر ۱۰ کاراکتر.",
    cardRequired: "شماره کارت الزامی است.",
    cardFormat: "شماره کارت باید ۱۶ رقم و با عدد ۶ شروع شود.",
    cardInvalid: "شماره کارت معتبر نیست.",
    cardInvalidShort: "شماره کارت معتبر نیست (۱۶ رقم با پیشوند ۶).",
    ibanRequired: "شماره شبا الزامی است.",
    ibanFormat: "شماره شبا باید با IR شروع شده و ۲۴ رقم بعد از آن بیاید.",
    ibanInvalid: "شماره شبا معتبر نیست.",
    ibanInvalidShort: "شماره شبا معتبر نیست (IR و ۲۴ رقم).",
    /** Repeater row reference in the validation summary. */
    repeaterRow: "{label} (ردیف {row})",
} as const;
