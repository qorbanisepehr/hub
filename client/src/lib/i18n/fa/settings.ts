/**
 * Persian dictionary — the `settings` section, verbatim from the
 * former single-file fa.ts. House rules live in ./index.ts.
 */
export const settings = {
    title: "تنظیمات",
    description:
        "مدیریت برندینگ، مجوزها، گزینه‌های فرم و ورود اطلاعات سیستم",
    tabs: {
        branding: {
            label: "برندینگ",
            description: "هویت بصری سیستم",
        },
        permissions: {
            label: "مجوزها",
            description: "دسترسی‌ها و نقش‌ها",
        },
        formOptions: {
            label: "گزینه‌های فرم",
            description: "مقادیر قابل انتخاب",
        },
        imports: {
            label: "ورود اطلاعات",
            description: "وارد کردن دسته‌ای",
        },
        tags: {
            label: "برچسب‌ها",
            description: "برچسب‌گذاری",
        },
        ai: {
            label: "هوش مصنوعی",
            description: "ارائه‌دهندگان AI",
        },
        templates: {
            label: "قالب خروجی",
            description: "فایل‌های قالب",
        },
    },
    branding: {
        identityTitle: "مشخصات برند",
        identityDescription:
            "نام برند در عنوان صفحه و بخش‌های مستقل متن نمایش داده می‌شود؛ زیرنام زیر لوگوتیپ ظاهر می‌شود.",
        colorsTitle: "رنگ‌های برند",
        colorsDescription:
            "رنگ اصلی و ثانویه برند در آرم پیش‌فرض، کد QR و بخش‌های مرتبط با برند در سراسر سامانه استفاده می‌شود.",
        themeTitle: "تم و تراکم",
        themeDescription:
            "شعاع گردی، اندازهٔ فونت پایه (که فاصله‌گذاری کل سامانه را مقیاس می‌دهد) و قلم بدنه؛ پس از ذخیره بدون بارگذاری مجدد صفحه اعمال می‌شود.",
        imagesTitle: "تصاویر برند",
        imagesDescription:
            "آرم، لوگوتیپ، فاوآیکون و تصویر اشتراک‌گذاری را بارگذاری کنید؛ تا زمان بارگذاری، نمونه پیش‌فرض نمایش داده می‌شود.",
        nameLabel: "نام برند",
        namePlaceholder: "نام سازمان یا شرکت",
        subNameLabel: "زیرنام",
        subNamePlaceholder: "مثلا: مدیریت اسناد و پرونده‌های پرسنلی",
        primaryColorLabel: "رنگ اصلی",
        primaryColorHint: "کد هگزادسیمال مانند #db7868",
        secondaryColorLabel: "رنگ ثانویه",
        secondaryColorHint: "کد هگزادسیمال مانند #1c2538",
        radiusLabel: "شعاع گردی",
        radiusHint: "عدد + rem یا px — بازهٔ ۰ تا ۲rem",
        densityLabel: "تراکم (فونت پایه)",
        fontLabel: "قلم بدنه",
        saveChanges: "ذخیره تغییرات",
        savedToast: "برندینگ با موفقیت ذخیره شد",
        imageSavedToast: "تصویر با موفقیت ذخیره شد",
        imageDeletedToast: "تصویر حذف شد و نمونه پیش‌فرض برگشت",
        fonts: {
            arad: "آراد (پیش‌فرض)",
            vazirmatn: "وزیرمتن",
            doran: "دوران",
        },
        densities: {
            compact: "فشرده — ۱۴px",
            standard: "استاندارد — ۱۶px",
            comfortable: "راحت — ۱۸px",
        },
        validation: {
            nameRequired: "نام برند الزامی است",
            maxChars: "حداکثر ۱۰۰ کاراکتر",
            invalidColor: "کد رنگ نامعتبر است",
            radiusFormat:
                "قالب مجاز: عدد + واحد rem یا px (مثلاً 0.2rem یا 4px)",
            radiusRange:
                "شعاع گردی باید بین ۰ تا ۲rem (یا ۰ تا ۳۲ پیکسل) باشد",
            densityFormat:
                "اندازهٔ فونت پایه باید بین ۱۲ تا ۲۰ پیکسل باشد",
        },
        images: {
            logoLabel: "آرم",
            logoDescription:
                "نماد برند؛ در کنار لوگوتیپ و کد QR نمایش داده می‌شود.",
            logotypeLabel: "لوگوتیپ",
            logotypeDescription:
                "نام برند به‌صورت تصویری؛ در هدر و صفحات عمومی.",
            faviconLabel: "فاوآیکون",
            faviconDescription:
                "آیکون تب مرورگر (ترجیحاً مربعی، PNG یا SVG).",
            ogLabel: "تصویر اشتراک‌گذاری",
            ogDescription:
                "پیش‌نمایش لینک در شبکه‌های اجتماعی (ترجیحاً ۱۲۰۰×۶۳۰).",
            typeError:
                "فقط تصاویر JPG، PNG، WebP، SVG یا ICO مجاز هستند.",
            sizeError: "حجم فایل نباید بیشتر از ۲ مگابایت باشد.",
            deleteLabel: "حذف تصویر",
            deleteConfirmLabel: "حذف",
            uploadFallback: "آپلود تصویر",
        },
    },
} as const;
