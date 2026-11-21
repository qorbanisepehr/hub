/**
 * The Persian UI dictionary — the single home for every string the shared
 * app chrome can render, so wording lives in data instead of scattered
 * across component trees.
 *
 * Rules of the house:
 * - Leaves are strings (or `{param}` templates resolved by `t()`); anything
 *   a component computes from runtime values stays a function-valued label
 *   next to its component (see `filter-labels-fa.ts` for the reui contract).
 * - Sections mirror ownership: `common` is any-feature vocabulary, the rest
 *   map to the shared stack that renders them.
 * - Feature-owned copy stays in the feature until its migration round; this
 *   file grows by moving strings in, never by adding unused ones.
 */
export const fa = {
    common: {
        close: "بستن",
        loading: "در حال بارگذاری",
        retry: "تلاش مجدد",
        back: "بازگشت",
        cancel: "انصراف",
        search: "جستجو",
        searchPlaceholder: "جستجو...",
        clearSearch: "پاککردن جستجو",
        actions: "عملیات",
        noResults: "نتیجه‌ای یافت نشد",
        noItemsFound: "موردی یافت نشد",
        selectPlaceholder: "انتخاب کنید",
        selectTitle: "انتخاب",
        delete: "حذف",
        deleteConfirmMessage: "آیا از حذف این مورد اطمینان دارید؟",
        confirmDelete: "تأیید حذف",
        active: "فعال",
        inactive: "غیرفعال",
        enable: "فعال کردن",
        disable: "غیرفعال کردن",
        login: "ورود",
        logout: "خروج",
        loggingOut: "در حال خروج...",
        dashboard: "داشبورد",
        account: "حساب کاربری",
        activeRole: "نقش فعال",
        confirm: "تأیید",
        save: "ذخیره",
        edit: "ویرایش",
        clear: "پاک کردن",
        openList: "باز کردن لیست",
        loadingEllipsis: "در حال بارگذاری…",
        loadingOptions: "در حال بارگذاری گزینه‌ها…",
        searchEllipsis: "جستجو…",
    },
    a11y: {
        breadcrumb: "مسیر صفحه",
        toggleSidebar: "باز و بسته کردن نوار کناری",
        logo: "لوگو",
        logotype: "لوگوتایپ",
    },
    viewer: {
        info: "اطلاعات",
        thumbnails: "تصاویر بندانگشتی",
        zoom: "بزرگ‌نمایی",
        fullscreen: "تمام‌صفحه",
        download: "دانلود",
        previous: "قبلی",
        next: "بعدی",
    },
    dataTable: {
        totalUnit: "مورد",
        totalSummary: "مجموع",
        empty: "هیچ موردی یافت نشد",
        filters: "فیلترها",
        viewMode: "حالت نمایش",
        settings: "تنظیمات",
        tableSettings: "تنظیمات جدول",
        toggleColumns: "نمایش/مخفی کردن ستونها",
        selectAllPageRows: "انتخاب همه ردیف‌های این صفحه",
        selectRow: "انتخاب این ردیف",
        datePlaceholder: "انتخاب تاریخ",
        selectedCount: "مورد انتخاب شد",
        selectionAnnouncement:
            "{count} مورد انتخاب شد؛ نوار عملیات دسته‌ای در دسترس است.",
        bulkToolbarLabel: "عملیات دسته‌ای برای {count} ردیف انتخاب‌شده",
        clearSelection: "لغو انتخاب",
        clearSelectionHint: "لغو انتخاب (Esc)",
    },
    errors: {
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
    },
    uploads: {
        typeError: "فرمت فایل انتخاب‌شده مجاز نیست.",
        sizeError: "حجم فایل بیشتر از حد مجاز است.",
        emptyImage: "آپلود تصویر",
        emptyAvatar: "آپلود عکس",
        deleteAvatar: "حذف عکس",
        avatarTypeError: "فقط فایل‌های تصویری (JPG, PNG, WebP, GIF) مجاز هستند.",
        avatarSizeError: "حجم فایل نباید بیشتر از ۲ مگابایت باشد.",
    },
    share: {
        title: "اشتراک‌گذاری",
        copyLink: "کپی لینک",
        linkCopied: "لینک کپی شد.",
        downloadQr: "دانلود QR",
        email: "ایمیل",
        sms: "پیامک",
    },
    export: {
        formatXlsx: "اکسل (xlsx)",
        formatCsv: "CSV (سازگار با Excel)",
        appliedFilters: "فیلترهای اعمال‌شده",
        template: "دانلود قالب",
        download: "دریافت خروجی",
        success: "خروجی با موفقیت ایجاد شد.",
        failed: "خطا در ایجاد خروجی.",
        templateSuccess: "قالب خالی با موفقیت دانلود شد.",
        templateFailed: "خطا در دانلود قالب.",
    },
    access: {
        protectedTitle: "دسترسی محافظت‌شده",
        checkErrorTitle: "خطا در بررسی دسترسی",
        checkErrorDescription:
            "خطایی در بررسی دسترسی رخ داده است. لطفاً بعداً دوباره تلاش کنید.",
        otpLabel: "کد تأیید",
    },
    userMenu: {
        roleSwitched: "نقش فعال تغییر کرد.",
    },
    /** Shared form chrome (components/forms) — caller-provided labels stay in features. */
    forms: {
        addItem: "افزودن",
        newItem: "آیتم جدید",
        itemHeader: "آیتم {n}",
        itemDetails: "جزئیات آیتم {n}",
        emptyItems: "آیتمی اضافه نشده است.",
        cardView: "نمایش کارتی",
        tableView: "نمایش جدولی",
        validationTitle: "بررسی اعتبار",
        needsFixCount: "{n} مورد نیاز به اصلاح",
        documentUploads: "بارگذاری مدارک",
        sendCode: "ارسال کد",
        resendCode: "ارسال مجدد",
        secondsUnit: "{n} ثانیه",
        amountSuffix: "ریال",
        placeLabel: "محل",
        province: "استان",
        city: "شهر",
        provinceCity: "استان و شهر",
        selectProvinceCity: "انتخاب استان و شهر",
        selectProvince: "انتخاب استان",
        neighborhood: "محله",
        postalCode: "کد پستی",
        address: "آدرس",
        plate: "پلاک",
        floor: "طبقه",
        unit: "واحد",
        contactTitle: "اطلاعات تماس",
        email: "ایمیل",
        mobile: "شماره موبایل",
        emailVerified: "ایمیل تأیید شد.",
        mobileVerified: "موبایل تأیید شد.",
        physicalCondition: "وضعیت جسمانی",
        disabilityType: "نوع معلولیت",
        invalidPhysicalCondition: "وضعیت جسمانی انتخاب‌شده معتبر نیست.",
        invalidDisabilityType: "نوع معلولیت انتخاب‌شده معتبر نیست.",
    },
} as const;

export type Dictionary = typeof fa;
