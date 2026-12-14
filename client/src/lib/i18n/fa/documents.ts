/**
 * Persian dictionary — the `documents` section, verbatim from the
 * former single-file fa.ts. House rules live in ./index.ts.
 */
export const documents = {
    title: "مدارک",
    /** Fallback display name when a document carries no structure/category. */
    defaultName: "مدرک",
    /** Fallback category when the id matches nothing in the tree. */
    otherCategory: "سایر",
    loading: "در حال بارگذاری...",
    deletedToast: "مدرک حذف شد",
    loadError: "خطا در بارگذاری مدارک",
    empty: "هیچ مدرکی آپلود نشده است",
    downloadFile: "دانلود {name}",
    deleteFile: "حذف {name}",
    /** Consequence text for the F11 delete confirm dialog. */
    deleteConfirmMessage:
        "«{name}» به سطل زباله منتقل می‌شود و بعداً قابل بازگردانی است.",
    restoreFile: "بازیابی {name}",
    deleteForeverFile: "حذف همیشگی {name}",
    goToSlide: "رفتن به اسلاید {n}",
    viewMode: "حالت نمایش",
    allCount: "همه ({count})",
    expandAll: "باز کردن همه",
    collapseAll: "بستن همه",
    fields: {
        category: "دسته‌بندی",
        file: "فایل",
        type: "نوع",
        size: "اندازه",
        date: "تاریخ",
        uploadedBy: "آپلود توسط",
        notes: "یادداشت",
    },
    view: {
        table: "جدول",
        grouped: "جدول دسته‌بندی",
        tree: "پوشه‌ای",
        card: "کارتی",
        list: "لیستی",
    },
    upload: {
        /** One phrase, three surfaces: modal title, section button, submit. */
        title: "آپلود مدرک",
        description: "فایل را انتخاب و اطلاعات را تکمیل کنید",
        browse: "انتخاب فایل",
        categoryPlaceholder: "انتخاب دسته‌بندی",
        categoryRequired: "دسته‌بندی را انتخاب کنید",
        singleFileOnly: "فقط یک فایل مجاز است",
        maxSize: "{name}: حداکثر اندازه ۵۰ مگابایت",
        unsupportedFormat: "{name}: فرمت پشتیبانی نمی‌شود",
        searchEmpty: "یافت نشد",
        notesLabel: "توضیحات:",
        notesPlaceholder: "توضیح کوتاه درباره مدرک...",
        unsavedTitle: "تغییرات ذخیره نشده",
        unsavedDescription:
            "تغییراتی اعمال کرده‌اید که ذخیره نشده است. آیا مطمئن هستید که می‌خواهید این پنجره را ببندید؟",
    },
    trash: {
        title: "سطل زباله",
        description: "مدارک حذف شده",
        empty: "سطل زباله خالی است",
        deletedAt: "تاریخ حذف",
        restoredToast: "مدرک بازیابی شد",
        deletedForeverToast: "مدرک برای همیشه حذف شد",
        /** Consequence text for the F11 force-delete confirm dialog. */
        deleteForeverMessage:
            "«{name}» برای همیشه حذف می‌شود؛ این عمل قابل بازگشت نیست.",
    },
    library: {
        title: "کتابخانه مدارک",
        /** The short section-button label (the modal carries the full title). */
        button: "کتابخانه",
        description: "مدارک قابل استفاده این کارمند",
        empty: "کتابخانه خالی است",
        select: "انتخاب",
        selectedToast: "مدرک از کتابخانه انتخاب شد",
        selectError: "خطا در انتخاب مدرک",
    },
    /** Server-parity message for a row placement's missing requirement. */
    rowDocsMessage: "{category}: برای «{row}» حداقل {min} فایل لازم است.",
    incompleteDocs: "مدارک ناقص",
    incompleteDocItem: "{label} ({count} از {min})",
    uploading: "در حال آپلود...",
    otherDocsCategory: "سایر مدارک",
    count: "{count} مدرک",
    previewFile: "پیش‌نمایش {name}",
    replaceFile: "جایگزینی {name}",
    deleteSuccessToast: "مدرک حذف شد.",
    deleteErrorToast: "خطا در حذف مدرک.",
    /** The per-entity upload card (entity-documents-section). */
    entityUpload: {
        title: "بارگذاری مدارک",
        hint: "مدارک مورد نیاز را بارگذاری کنید. فرمت‌های مجاز: PDF، JPEG، PNG، WebP.",
        identityDocuments: "مدارک هویتی",
        nationalCard: "کارت ملی",
        nationalCardFront: "کارت ملی — رو",
        nationalCardBack: "کارت ملی — پشت",
        birthCertificate: "شناسنامه",
        birthCertificatePage1: "شناسنامه — صفحه اول",
        birthCertificatePage2: "شناسنامه — صفحه دوم",
        birthCertificatePage3: "شناسنامه — صفحه سوم",
        birthCertificatePage4: "شناسنامه — صفحه چهارم",
        birthCertificatePage5: "شناسنامه — صفحه پنجم",
        resume: "رزومه",
        orphanedDocs: "سایر مدارک بارگذاری‌شده — {label}",
        additionalDocuments: "مدارک تکمیلی",
        typePlaceholder: "نوع مدرک",
        notesPlaceholder: "توضیحات (اختیاری)",
        add: "افزودن",
    },
} as const;
