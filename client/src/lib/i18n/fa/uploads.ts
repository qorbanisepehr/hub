/**
 * Persian dictionary — the `uploads` section, verbatim from the
 * former single-file fa.ts. House rules live in ./index.ts.
 */
export const uploads = {
    typeError: "فرمت فایل انتخاب‌شده مجاز نیست.",
    sizeError: "حجم فایل بیشتر از حد مجاز است.",
    emptyImage: "آپلود تصویر",
    emptyAvatar: "آپلود عکس",
    deleteAvatar: "حذف عکس",
    avatarTypeError: "فقط فایل‌های تصویری (JPG, PNG, WebP, GIF) مجاز هستند.",
    avatarSizeError: "حجم فایل نباید بیشتر از ۲ مگابایت باشد.",
    browse: "انتخاب فایل‌ها",
    description: "PDF, DOC/DOCX, XLSX, CSV, PNG, یا JPG",
    dragging: "برای اضافه کردن رها کنید",
    dropTitle: "برای آپلود کلیک کنید یا فایل‌ها را رها کنید",
    unsupportedType: "این نوع فایل پشتیبانی نمی‌شود.",
    removeFile: "حذف فایل",
    typeImage: "تصویر",
    typeTable: "جدول",
    unknownType: "نوع نامشخص",
    fileDeleted: "فایل حذف شد",
    fileDeleteError: "خطا در حذف فایل",
    fileUploaded: "فایل با موفقیت آپلود شد",
    fileUploadError: "خطا در بارگذاری فایل",
    validation: {
        minSize: "حجم فایل نباید کمتر از {size} باشد.",
        maxSize: "حجم فایل نباید بیشتر از {size} باشد.",
        format: "فرمت فایل مجاز نیست.",
        minWidth: "عرض تصویر باید حداقل {n} پیکسل باشد.",
        minHeight: "ارتفاع تصویر باید حداقل {n} پیکسل باشد.",
        maxWidth: "عرض تصویر نباید بیشتر از {n} پیکسل باشد.",
        maxHeight: "ارتفاع تصویر نباید بیشتر از {n} پیکسل باشد.",
        invalidImage: "فایل تصویری معتبر نیست.",
    },
    /** File-size units (lib/file-utils.tsx formatBytes). */
    fileSize: {
        zero: "۰ بایت",
        byte: "بایت",
        kilobyte: "کیلوبایت",
        megabyte: "مگابایت",
        gigabyte: "گیگابایت",
    },
} as const;
