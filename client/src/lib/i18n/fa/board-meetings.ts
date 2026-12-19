/**
 * Persian dictionary — the `boardMeetings` section, verbatim from the
 * former single-file fa.ts. House rules live in ./index.ts.
 */
export const boardMeetings = {
    /** The management bank's table columns. */
    columns: {
        date: "تاریخ جلسه",
        number: "شمارهٔ جلسه",
        attendees: "حاضران",
        smartSummary: "خلاصه هوشمند",
        view: "مشاهده",
    },
    /** The meeting's structural sections — tab titles and stat cards. */
    sections: {
        documents: "اسناد و مصوبات",
        documentsHint: "سند پیوست",
        attendees: "حاضرین",
        agenda: "دستور جلسه",
        smartSummary: "خلاصهٔ هوشمند",
        minutes: "صورتجلسه",
    },
    /** Meeting tags — the column, the list filter, the edit dialog, the detail header. */
    tags: {
        label: "برچسب‌ها",
        none: "بدون برچسب",
        showOthers: "نمایش جلسات دیگر با برچسب {name}",
        addPlaceholder: "افزودن برچسب…",
        noneFound: "برچسبی یافت نشد",
        noneSelected: "برچسبی انتخاب نشده است",
        inlineCreatePlaceholder: "ایجاد تگ جدید بدون خروج از جلسه…",
        inlineCreateAction: "افزودن تگ",
        inlineCreatedToast: "تگ «{name}» ساخته شد",
        removeOne: "حذف {name}",
        suggestAction: "پیشنهاد هوشمند برچسب‌ها",
        suggesting: "در حال پیشنهاد…",
        suggestStep: "در حال خواندن واژگان برچسب‌ها (بخش {index} از {total})…",
        suggestFailed: "خطا در پیشنهاد برچسب‌ها",
        suggestionToast:
            "{n} برچسب پیشنهادی به فهرست اضافه شد — پیش از ذخیره بازبینی کنید",
        editHint:
            "فهرست کامل برچسب‌های جلسه ذخیره می‌شود؛ آنچه تیک بخورد همان برچسب‌های نهایی است.",
    },
    /** The archive list page. */
    list: {
        title: "جلسات هیئت مدیره",
        description: "آرشیو جلسات، صورتجلسه‌ها و مصوبات هیئت مدیره",
        searchPlaceholder: "جستجوی تاریخ یا عنوان جلسه...",
        totalUnit: "جلسه",
        filters: {
            dateFrom: "از تاریخ",
            dateTo: "تا تاریخ",
        },
        filterSummary: {
            search: "جستجو: {value}",
            dateFrom: "از تاریخ: {value}",
            dateTo: "تا تاریخ: {value}",
            tags: "برچسب‌ها: {value}",
        },
        viewModes: { table: "جدول", card: "کارتی", calendar: "تقویم" },
        actions: {
            create: "جلسهٔ جدید",
            export: "خروجی",
            bundle: "بستهٔ جلسات",
            refresh: "تازه‌سازی",
            sync: "همگام‌سازی با منبع",
            generateMissing: "تولید خلاصه برای جلسات تولیدنشده",
            regenerate: "بازتولید خلاصه برای جلسات دارای خلاصه",
            summarizeSelected: "تولید خلاصه برای انتخاب‌شده‌ها",
            bundleSelected: "بستهٔ انتخاب‌شده‌ها",
        },
        export: {
            title: "خروجی جلسات هیئت مدیره",
            description:
                "خروجی اکسل، CSV یا سند چاپی (PDF/Word) از آرشیو جلسات",
            formatPdf: "سند PDF",
            formatDocx: "سند Word",
            success: "خروجی جلسات هیئت مدیره با موفقیت ایجاد شد.",
        },
    },
    /** The meeting detail page. */
    detail: {
        notFound: "جلسه یافت نشد",
        back: "بازگشت به جلسات",
        title: "جلسه {date}",
        actions: {
            export: "خروجی",
            custom: "انتخاب فرمت، قالب و بخش‌ها",
            bundleFull: "بستهٔ کامل (همهٔ پیوست‌ها)",
            edit: "ویرایش",
        },
        tabs: {
            overview: "نمای کلی",
            ai: "تحلیل هوشمند",
            summary: "خلاصهٔ صورتجلسه",
        },
        badges: {
            manual: "جلسهٔ دستی",
            userEdited: "ویرایش‌شده توسط کاربر",
            synced: "همگام با منبع",
            summarizing: "در حال تولید خلاصه",
            hasSummary: "خلاصه دارد",
        },
        import: {
            title: "منبع و جزئیات ایمپورت",
            source: "منبع",
            sourceManual: "ثبت دستی",
            importedAt: "زمان ایمپورت",
            dataSource: "منبعِ داده",
        },
    },
    /** The stat cards under the detail header. */
    stats: {
        smartSummaryHas: "دارد",
        smartSummaryNotGenerated: "تولید نشده",
        smartSummaryNone: "بدون خلاصه",
        minutesChars: "{n} کاراکتر",
        minutesEmpty: "خالی",
    },
    /** The card view of the list. */
    card: {
        untitled: "بدون عنوان",
        attendeesShort: "حاضر",
    },
    /** The calendar view of the list. */
    calendar: {
        monthView: "نمای ماه",
        yearView: "نمای سال",
        month: "ماه",
        year: "سال",
        prevDozenYears: "۱۲ سال قبل",
        nextDozenYears: "۱۲ سال بعد",
        prevYear: "سال قبل",
        nextYear: "سال بعد",
        prevMonth: "ماه قبل",
        nextMonth: "ماه بعد",
        currentMonth: "ماه جاری",
        emptyMonth: "در این ماه جلسه‌ای ثبت نشده است.",
        emptyYear: "در این سال جلسه‌ای ثبت نشده است.",
    },
    /** The minutes preview card. */
    minutes: {
        empty: "صورتجلسه‌ای برای این جلسه ثبت نشده است",
        collapse: "بستن به نمای کوتاه",
        expand: "خواندن کل صورتجلسه",
        remaining: "کاراکتر دیگر",
    },
    /** The edit dialog. */
    edit: {
        title: "ویرایش جلسه",
        description:
            "فیلدهایی که در اختیار انسان است. ستون‌های رجیستری با همگام‌سازی به‌روز می‌شوند و خلاصهٔ هوش مصنوعی از تب تحلیل هوشمند می‌آید.",
        saving: "در حال ذخیره…",
        save: "ذخیرهٔ تغییرات",
        titleLabel: "عنوان",
        titlePlaceholder: "عنوان جلسه",
        charCount: "{n} کاراکتر",
        attendeesLabel: "حاضران",
        attendeesHint:
            "ویرایش این فهرست، جلسه را در برابر بازنویسی همگام‌سازی بعدی قفل می‌کند.",
        attendeesEmpty: "هنوز حاضری ثبت نشده است.",
        addAttendee: "افزودن حاضر",
        removeAttendeeRow: "حذف این ردیف",
        attendeeNameLabel: "نام حاضر {n}",
        attendeeNamePlaceholder: "نام و نام خانوادگی",
        attendeeRoleLabel: "نقش حاضر {n}",
        attendeePresent: "حاضر",
        attendeePresentAria: "وضعیت حضور ردیف {n}",
        attendeeNameMissing: "نام حاضر ردیف {n} خالی است.",
        roles: {
            chair: "رئیس",
            member: "عضو",
            secretary: "دبیر",
            observer: "ناظر",
            guest: "مهمان",
        },
    },
    /** The manual-create dialog (table 7.2) — the registry key plus the
     * same human fields the edit dialog owns. */
    create: {
        title: "ثبت جلسهٔ دستی",
        description:
            "جلسه‌ای که از منبعی نرسیده است. تاریخ و توالی، کلید رجیستری را می‌سازند و بعد از ثبت دیگر تغییر نمی‌کنند؛ همین فیلدها از ابتدا در اختیار شماست و همگام‌سازی بعدی چیزی از آن‌ها بازنمی‌گرداند.",
        save: "ثبت جلسه",
        saving: "در حال ثبت…",
        dateLabel: "تاریخ جلسه",
        dateHint: "روزی که آرشیو جلسه را زیر آن ثبت می‌کند.",
        dateMissing: "تاریخ جلسه را انتخاب کنید.",
        sequenceLabel: "توالی",
        sequenceHint: "جلسهٔ چندمِ همان روز؛ ۱ یعنی جلسهٔ اول یا تنها جلسهٔ آن روز.",
        sequenceInvalid: "توالی باید عددی صحیح و دست‌کم ۱ باشد.",
        titleMissing: "عنوان جلسه الزامی است.",
        emptyAction: "ثبت جلسهٔ دستی",
    },
    /** The documents tab and its upload dialogs. */
    documents: {
        bulkUpload: "بارگذاری گروهی",
        upload: "بارگذاری سند",
        empty: "سندی برای این جلسه بارگذاری نشده است",
        fileRequired: "انتخاب فایل الزامی است",
        decisionNumberRequired: "شمارهٔ مصوبه الزامی است",
        uploadFailed: "بارگذاری ناموفق بود",
        uploadTitle: "بارگذاری سند جلسه",
        uploadDescription:
            "مصوبات و پیوست‌های جلسه در آرشیو اسناد هاب نگهداری می‌شوند.",
        uploadAction: "بارگذاری",
        fileLabel: "فایل",
        decisionNumberLabel: "شمارهٔ مصوبه",
        decisionNumberPlaceholder: "مثلاً ۱۰۰۱/ص/۱۴۰۴",
        decisionNumberPlaceholderShort: "۱۰۰۱/ص/۱۴۰۴",
        titleLabel: "عنوان (اختیاری)",
        noteLabel: "یادداشت (اختیاری)",
        bulkMaxFiles: "در هر بارگذاری گروهی حداکثر {n} فایل مجاز است",
        bulkDecisionRequired: "شمارهٔ مصوبه برای همهٔ فایلها الزامی است",
        bulkFailed: "بارگذاری گروهی ناموفق بود",
        bulkTitle: "بارگذاری گروهی اسناد",
        bulkDescription:
            "چندین مصوبه را یکجا برای این جلسه بارگذاری کنید؛ شمارهٔ مصوبهٔ هر فایل جداگانه ثبت می‌شود و نتیجهٔ هر فایل در پایان گزارش داده می‌شود.",
        filesLabel: "فایل‌ها",
        bulkHint: "پس از انتخاب، شمارهٔ مصوبهٔ هر فایل را وارد کنید.",
        reportTitle: "گزارش بارگذاری",
        reportImported: "{n} فایل بارگذاری شد",
        reportSkipped: "{n} تکراری رد شد",
        reportFailed: "{n} ناموفق بود",
        reportDone: "پایان",
        reportItemLabel: "سند {n}",
        reportDuplicate: "تکراری",
        reportNothing: "چیزی بارگذاری نشد.",
        noTitle: "بدون عنوان",
        noNumber: "بدون شمارهٔ ثبت",
        acceptHint: "PDF، JPG، PNG یا WebP",
        retryFailed: "تلاش مجدد فایل‌های ناموفق",
        editAction: "ویرایش مصوبه",
        editTitle: "ویرایش مصوبه",
        editDescription:
            "شمارهٔ ثبت و عنوان این مصوبه را اصلاح کنید؛ فایل و دستهٔ آن بدون تغییر می‌ماند. عنوان خالی یعنی حذف عنوان فعلی.",
    },
    /** The detail page's export dialog. */
    exportDialog: {
        title: "خروجی گرفتن",
        description:
            "این انتخاب‌ها فقط برای همین یک خروجی است و جایی ذخیره نمی‌شود.",
        download: "دریافت فایل",
        formatLegend: "فرمت خروجی",
        templateLegend: "قالب سند",
        pdfNote:
            "PDF همیشه از سند تولیدی ساخته می‌شود و قالب فایل نمی‌گیرد.",
        defaultTemplateNote:
            "قالب پیش‌فرضِ این فرمت «{name}» است؛ برای همین خروجی می‌توانید عوضش کنید.",
        noDefaultNote:
            "برای این فرمت پیش‌فرضی تعیین نشده؛ سند تولیدی انتخاب شده است.",
        noTemplate: "بدون قالب — سند تولیدی",
        defaultBadge: "پیش‌فرض",
        noTemplatesNote:
            "برای این فرمت قالبی ثبت نشده؛ سند تولیدی استفاده می‌شود.",
        sectionsLegend: "بخش‌ها",
        sectionsNote:
            "همهٔ بخش‌ها به ترتیب همیشگی چاپ می‌شوند مگر آنکه چیزی را بردارید.",
        noneSelected:
            "هیچ بخشی انتخاب نشده — فایل فقط عنوان و سربرگ را خواهد داشت.",
        reset: "برگرداندن به همه",
    },
    /** The bundle (multi-meeting zip) dialog. */
    bundle: {
        formatsFailed: "دریافت قالب‌ها ناموفق بود.",
        queued: "بسته در پس‌زمینه ساخته می‌شود.",
        queuedDescription:
            "{count} جلسه؛ پس از آماده شدن در اعلان‌ها خبر داده می‌شود.",
        failed: "ساخت بسته انجام نشد.",
        failedDescription: "لطفاً انتخاب را محدودتر کنید یا دوباره تلاش کنید.",
        title: "دانلود بستهٔ جلسات",
        descriptionAll:
            "همهٔ جلساتی که در نمای فعلی می‌بینید در یک بسته قرار می‌گیرند.",
        descriptionSelected:
            "{count} جلسهٔ انتخاب‌شده در یک بسته قرار می‌گیرد.",
        build: "ساخت بسته",
        formatsLegend: "قالب‌های فایل",
        noneSelected: "حداقل یک قالب را انتخاب کنید.",
        includeDocuments: "افزودن اسناد و پیوست‌ها",
        includeDocumentsHint: "برای افزودن اسناد، اجازهٔ دانلود اسناد لازم است.",
    },
    /** The bulk summary-generation dialog. */
    bulkSummary: {
        hasSummaryBadge: "خلاصه دارد",
        blockedBadge: "قابل اجرا نیست",
        titleSelected: "خلاصهٔ جلسات انتخاب‌شده",
        titleGenerate: "تولید خلاصه برای جلسات تولیدنشده",
        titleRegenerate: "بازتولید خلاصه برای جلسات دارای خلاصه",
        selectedHint:
            "{count} جلسهٔ انتخاب‌شده؛ هر جلسه یک اجرای مدل است و زمان می‌برد.",
        regenerateHint:
            "جلساتی که خلاصه دارند انتخاب نشده‌اند؛ برای بازتولید، خودتان تیک بزنید.",
        blockedHint: "{count} جلسه در حال حاضر قابل اجرا نیست.",
        allHaveSummary:
            "{count} جلسه خلاصه دارد. موارد دلخواه را برای بازتولید انتخاب کنید؛ هر جلسه یک اجرای مدل است و زمان می‌برد.",
        noneHaveSummary:
            "{count} جلسه خلاصه ندارد. موارد دلخواه را انتخاب کنید؛ هر جلسه یک اجرای مدل است و زمان می‌برد.",
        searchPlaceholder: "جستجو در شماره یا عنوان جلسه…",
        selectRunnable: "انتخاب همهٔ قابل‌اجرا",
        selectVisible: "انتخاب همهٔ نمایش‌داده‌شده‌ها",
        selectedCount: "{picked} انتخاب شده",
        selectedOfTotal: " از {total} جلسه",
        emptyList: "جلسه‌ای برای نمایش نیست.",
        emptySearch: "جلسه‌ای با این عبارت پیدا نشد.",
        emptyNoSummary: "هیچ جلسهٔ دارای خلاصه‌ای در این فیلتر نیست.",
        emptyAllSummarized: "همهٔ جلسات این فیلتر خلاصه دارند.",
        showMore: "نمایش جلسات بیشتر",
        generateFor: "تولید برای",
        regenerateFor: "بازتولید برای",
        runFor: "اجرا برای",
        runSummary: "{action} {count} جلسه",
    },
    /** The AI summary: fields, statuses, failure reasons, run modes. */
    summary: {
        modes: { review: "پیشنهاد بده", apply: "مستقیم بنویس" },
        modelDefault: "مدل پیش‌فرضِ ایجنت",
        emptyNotGenerated: "هنوز خلاصه‌ای برای این جلسه تولید نشده است.",
        emptyNotAccepted: "این جلسه خلاصهٔ پذیرفته‌شده‌ای ندارد.",
        generate: "تولید خلاصه",
        fields: {
            executiveSummary: "خلاصهٔ مدیریتی",
            topics: "موضوعات مطرح‌شده",
            bulletPoints: "نکات کلیدی",
            keyDecisions: "تصمیمات و مصوبات",
            suggestedTags: "برچسب‌های پیشنهادی",
        },
        statuses: {
            ok: "کامل",
            partial: "ناقص",
            failed: "ناموفق",
            pending: "در حال پردازش",
            none: "بدون خلاصهٔ پذیرفته‌شده",
        },
        reasons: {
            notConfigured: "هیچ ارائه‌دهندهٔ فعالی برای هوش مصنوعی تنظیم نشده است.",
            noStructuredOutput: "مدل به‌جای ساختار خواسته‌شده، متن آزاد برگرداند.",
            noFieldsReturned:
                "مدل ساختار درستی برگرداند اما همهٔ فیلدها خالی بودند.",
            unavailable:
                "ارائه‌دهندهٔ هوش مصنوعی پاسخ نداد؛ اتصال قطع شد یا مدل هنوز آماده نبود.",
            abandoned:
                "اجرای این خلاصه هرگز به پایان نرسید؛ احتمالاً پردازش صف متوقف شده بود.",
            empty: "مدل برای این فیلد چیزی ننوشت.",
            unknown: "دلیل نامشخصی ثبت شده است.",
        },
        fieldStatuses: { ok: "تولید شد", failed: "تولید نشد" },
        liveWriting: "در حال نوشتن…",
        liveReady: "آماده شد",
        stale: "از اجرای بعدی به‌روز نشده",
        regenerateField: "بازتولید {label}",
        fieldNotGenerated: "هنوز تولید نشده است.",
        fieldWroteNothing: "این اجرا چیزی برای این بخش ننوشت.",
        modelLine: "مدل: {provider}/{model}",
        modelUnknown: "مدل اجرا مشخص نیست",
        regenerateTitle: "بازتولید بخش‌های انتخابی",
        regenerateDescription:
            "فقط همین بخش‌ها دوباره ساخته می‌شوند و به‌صورت پیشنهاد ثبت می‌شوند؛ بقیهٔ خلاصه دست‌نخورده می‌ماند.",
        regenerateFields: "بازتولید بخش‌ها",
        regenerate: "بازتولید",
        fieldsLegend: "بخش‌ها",
        pickAtLeastOne: "دست‌کم یک بخش را انتخاب کنید.",
        mergeLabel: "ترکیب با نسخهٔ فعلی",
        mergeOnHint:
            "مدل نسخهٔ پذیرفته‌شده را هم می‌بیند و آن را با صورتجلسه تطبیق می‌دهد.",
        mergeOffHint: "فیلدهای انتخابی از نو و فقط از روی صورتجلسه نوشته می‌شوند.",
    },
    /** The proposal decision panel. */
    decision: {
        emptyTitle: "این اجرا پیشنهادی نساخت",
        emptyFallback: "مدل چیزی تولید نکرد که قابل پذیرش باشد.",
        retry: "می‌توانید دوباره اجرا بگیرید.",
        closing: "در حال بستن…",
        title: "پیشنهاد تازه برای این جلسه",
        description:
            "هر بخش را جدا تصمیم بگیرید؛ آنچه تیک نخورد روی رکورد جلسه نوشته نمی‌شود.",
        fieldsLegend: "بخش‌های خلاصه",
        selectAll: "انتخاب همه",
        selectNone: "هیچ‌کدام",
        tagsUnchanged: "برچسب‌های جلسه بدون تغییر می‌مانند.",
        tagsAdded: "{count} برچسب افزوده",
        tagsRemoved: "{count} برچسب حذف",
        dismiss: "کنار گذاشتن پیشنهاد",
        register: "ثبت تصمیم",
        registering: "در حال ثبت…",
        acceptField: "پذیرش {label}",
        currentValue: "مقدار فعلی: ",
        meetingTagsLegend: "برچسب‌های جلسه",
        noTagProposal:
            "این اجرا برچسبی پیشنهاد نکرده است؛ تیک‌ها روی برچسب‌های فعلی جلسه بسته می‌مانند.",
        newBadge: "جدید",
        nothingRecorded: "چیزی ثبت نشده است",
    },
    /** A live summary run's status block. */
    run: {
        finished: "اجرا تمام شد",
        finishedDescription: "نتیجه در همین‌جا به‌روز شد.",
        failed: "اجرا ناموفق بود",
        retryHint: "این اجرا تلاش دوباره نمی‌شود؛ می‌توانید دوباره اجرا بگیرید.",
        queued: "در صف",
        queuedLong: "در صف اجرا",
        running: "در حال اجرا",
        ready: "آماده",
        generating: "در حال تولید خلاصه",
        stop: "توقف اجرا",
        close: "بستن این پیام",
        noWorker: "هنوز کارگری این اجرا را برنداشته است.",
        willUpdate: "نتیجه همین‌جا به‌روز می‌شود.",
        allFields: "همهٔ بخش‌ها دوباره نوشته می‌شوند.",
        fieldsLine: "{count} بخش: {fields}",
        steps: {
            active: {
                preparing: "در حال آماده‌سازی درخواست",
                prompting: "در حال نوشتن دستور به مدل",
                callingModel: "مدل در حال پاسخ دادن است",
                parsing: "در حال بررسی پاسخ مدل",
                storing: "در حال ثبت نتیجه روی جلسه",
            },
            done: {
                preparing: "درخواست آماده شد",
                prompting: "دستور مدل نوشته شد",
                callingModel: "پاسخ مدل رسید",
                parsing: "پاسخ بررسی شد",
                storing: "نتیجه روی جلسه ثبت شد",
            },
            hints: {
                preparing:
                    "صورتجلسه و تنظیمات خوانده می‌شود؛ اتصالی به مدل هنوز باز نشده است.",
                prompting: "درخواست به ارائه‌دهنده فرستاده می‌شود.",
                callingModel:
                    "پاسخ مدل معمولاً چند ده ثانیه طول می‌کشد؛ چیزی از دست نمی‌رود اگر این برگه را ببندید.",
                parsing: "پاسخ مدل به بخش‌های خلاصه تبدیل می‌شود.",
                storing:
                    "خلاصه در حال ذخیره است؛ نتیجه به‌صورت پیشنهاد ثبت می‌شود.",
            },
        },
    },
    /** The list's live bulk-run banner. */
    batch: {
        title: "تولید خلاصه در جریان است",
        description:
            "{count} جلسه در انتظار اجرا است. با توقف، اجراهای باقی‌مانده پیش از آنکه مدل فراخوانی شود کنار گذاشته می‌شوند.",
    },
    /** The export-template settings page. */
    templates: {
        tabs: { library: "قالب‌ها", guide: "راهنمای نگارش" },
        libraryTitle: "کتابخانهٔ قالب‌ها",
        libraryDescriptionLead:
            "هر فرمت کتابخانهٔ خودش را دارد. خودِ فایل تصمیم می‌گیرد چه چاپ شود: اگر",
        libraryDescriptionTail:
            "داشته باشد سند تولیدی همان‌جا نوشته می‌شود، و اگر نداشته باشد خودِ فایل سند است و فقط نام‌های داخلش پر می‌شوند.",
        refresh: "بازخوانی",
        upload: "بارگذاری",
        templateCount: "{count} قالب",
        noTemplateHint: "بدون قالب، خروجی پیش‌فرض تولید می‌شود.",
        jsonHintTitle: "در JSON، مقدار متنی را داخل گیومه بگذارید",
        jsonHintRight: "درست است؛",
        jsonHintException: "تنها استثناست و بدون گیومه می‌آید. نوشتن",
        jsonHintInvalid:
            "بدون گیومه خروجی را نامعتبر می‌کند و خطای ۴۲۲ می‌گیرد.",
        emptyTitle: "هنوز قالب {format} ندارید",
        emptyDescription:
            "بدون قالب، خروجی همان سند تولیدی همیشگی است. یک فایل {accept} بارگذاری کنید تا چیدمان خودتان را داشته باشید.",
        emptyUpload: "بارگذاری اولین قالب",
        defaultBadge: "پیش‌فرض",
        sizeUnit: "کیلوبایت",
        lastChanged: "آخرین تغییر: ",
        deletedUser: "کاربر حذف‌شده",
        preview: "پیش‌نمایش با جدیدترین جلسه",
        makeDefault: "پیش‌فرض کردن",
        download: "دانلود فایل",
        replace: "جایگزینی فایل",
        uploadTitle: "بارگذاری قالب",
        uploadJsonDescription:
            "فایل JSON را انتخاب کنید. مقدارهای متنی را داخل گیومه بگذارید؛ {{content}} تنها استثناست و بدون گیومه می‌آید.",
        uploadFileDescription:
            "فایل {format} را انتخاب کنید. اگر در آن {{content}} بنویسید، سند تولیدی همان‌جا نوشته می‌شود؛ اگر نه، خودِ فایل سند است و فقط نام‌ها پر می‌شوند.",
        dropTitle: "فایل {format} را اینجا رها کنید",
        dropDescription:
            "فقط {accept} — نام فایل در کلید ذخیره‌سازی می‌آید و تغییر نمی‌کند.",
        browse: "انتخاب فایل",
        nameLabel: "نام قالب",
        namePlaceholder: "مثلاً نامهٔ رسمی جلسه",
        defaultForFormat: "پیش‌فرضِ {format} باشد",
        nameHint:
            "نام فایلی که انتخاب می‌کنید در کلیدِ ذخیره‌سازی می‌آید و هرگز تغییر نمی‌کند؛ نامی که اینجا می‌نویسید فقط برای نمایش است.",
        replaceTitle: "جایگزینی فایل قالب",
        replaceDescription:
            "فایل جدید جایگزین «{name}» می‌شود؛ نام، پیش‌فرض و آدرس قالب عوض نمی‌شوند.",
        replaceAction: "جایگزینی",
        replaceDropTitle: "فایل {format} تازه را اینجا رها کنید",
        replaceDropDescription: "فقط {accept} — فایل فعلی بازنویسی می‌شود.",
        downloadCurrent: "دانلود فایل فعلی",
        replaceWarning:
            "فایل فعلی بازنویسی می‌شود و بازگشتی ندارد. اگر می‌خواهید نسخهٔ قبلی بماند، به‌جای جایگزینی یک قالب تازه بارگذاری کنید.",
        sectionsTitle: "بخش‌های سند چاپی",
        sectionsDescriptionLead: "این‌ها",
        sectionsDescriptionAlways: "پیش‌فرضِ همیشگی",
        sectionsDescriptionBody:
            "هستند: هر جلسه با همین بخش‌ها چاپ می‌شود، مگر آنکه در پنجرهٔ خروجی چیز دیگری انتخاب شود. آن پنجره برای",
        sectionsDescriptionOnce: "همان یک خروجی",
        sectionsDescriptionTail:
            "است و چیزی ذخیره نمی‌کند. ترتیب همین است که در خروجی می‌آید؛ یک جلسه می‌تواند قالبِ خودش را داشته باشد.",
        sectionsNoDefault:
            "(هنوز قالبی ذخیره نشده؛ فهرست بالا همان پیش‌فرضِ برنامه است.)",
        overrideCount:
            "{count} جلسه قالبِ مخصوص خود را دارد و از این فهرست پیروی نمی‌کند.",
    },
    /** The authoring guide: tester, shapes, names. */
    guide: {
        tabs: { test: "بررسی", shapes: "شکل‌ها", names: "نام‌ها" },
        placeholderLead: "مثلا:",
        testerTitle: "قالب خود را اینجا بچسبانید",
        testerDescription:
            "هرچه بنویسید همین‌جا بررسی می‌شود — بدون اینکه چیزی ذخیره شود و بدون اینکه به جلسه‌ای نیاز باشد. نامی که شناخته نشود قرمز می‌شود.",
        testerEmpty: "خالی است — هرچه بنویسید بررسی می‌شود.",
        testerValid: "همهٔ نام‌ها شناخته شدند.",
        testerSuggestion: "شاید: ",
        shapesTitle: "چهار شکل، با یک نشانه",
        shapesDescription:
            "همه از یک نشانه می‌آیند. آنچه میان دو نشانه بنویسید به تعداد رکورد تکرار می‌شود، و شکل خروجی از همان بستگی دارد — نه از خودِ نشانه.",
        shapeTableTitle: "سطر جدول",
        shapeTableNote:
            "نشانه‌ها داخل یک سطر جدول بنشینند؛ آن سطر به تعداد رکورد تکرار می‌شود.",
        shapeBulletsTitle: "فهرست گلوله‌ای",
        shapeBulletsNote:
            "یک بند فهرست‌دار در Word بنویسید و آن را میان دو نشانه بگذارید؛ گلوله را خود Word می‌کشد.",
        shapeNumbersTitle: "فهرست شماره‌دار",
        shapeNumbersNote:
            "مانند قبلی، با بند شماره‌دار. شماره‌ها را Word می‌گذارد، پس با حذف یک بند خودش جابه‌جا می‌شوند.",
        shapeInlineTitle: "درون یک جمله",
        shapeInlineNote:
            "وقتی فهرست داخل جمله می‌خواهید، نشانه‌ها را بردارید و جداکننده را بعد از خط عمودی بگذارید.",
        shapeWrappedTitle: "با نشانه‌گذاری دور هر مورد",
        shapeWrappedNote:
            "جداکننده میانِ موارد می‌نشیند و نمی‌تواند بگوید یک مورد کجا تمام شد — این شکل هر مورد را جدا می‌کند. دو بخش بیرونی هرچه می‌خواهید بنویسید؛ اگر خالی باشند همان جداکنندهٔ ساده است.",
        shapeWrappedExample: "«بودجه» «مالی»",
        namesTitle: "همهٔ نام‌ها، یک‌جا",
        namesDescription:
            "هر نام یک بار، و کنارش آنچه می‌تواند بکند. نامی که در فایل نباشد دست‌نخورده چاپ می‌شود، پس غلط املایی در خروجی می‌بینید — و در جعبهٔ بالا زودتر پیدایش می‌کنید.",
        namesSearchPlaceholder: "جست‌وجوی نام یا برچسب",
        kinds: { all: "همه", single: "تکی", repeat: "تکرارشونده", list: "فهرست" },
        nameNotFound: "نامی با این نشانه پیدا نشد.",
    },
    /** The print-sections editor's a11y labels. */
    sectionEditor: {
        section: "بخش {label}",
        moveUp: "بالا بردن {label}",
        moveDown: "پایین بردن {label}",
    },
    /** Toast messages owned by the feature's hooks and pages. */
    toasts: {
        runInFlight: "اجرای این جلسه هنوز تمام نشده است",
        runInFlightDescription:
            "تا پایان همین اجرا امکان شروع اجرای تازه نیست؛ پس از پایان، نتیجه همین‌جا می‌آید.",
        noProposal: "پیشنهادی برای تصمیم باقی نمانده است",
        noProposalDescription:
            "اجرای دیگری این خلاصه را ثبت کرده یا پیشنهاد قبلی جایگزین شده است.",
        acceptFailed: "ثبت تصمیم ناموفق بود",
        proposalGone: "این پیشنهاد دیگر وجود ندارد.",
        proposalGoneDescription:
            "پیشنهاد پیش‌تر پذیرفته یا کنار گذاشته شده است؛ وضعیت جلسه به‌روز شد.",
        dismissFailed: "بستن پیشنهاد انجام نشد.",
        summaryQueued: "درخواست خلاصه ثبت شد",
        summaryQueuedWithSkipped:
            "{queued} جلسه در صف قرار گرفت؛ {skipped} مورد دیگر واجد شرایط نبود.",
        summaryQueuedSimple: "{queued} جلسه در صف قرار گرفت.",
        summaryRequestFailed: "ثبت درخواست ناموفق بود",
        runCancelled: "اجرای خلاصه متوقف شد",
        nothingToCancel: "اجرایی برای توقف وجود ندارد",
        nothingToCancelDescription:
            "این اجرا به پایان رسیده یا هنوز آغاز نشده است؛ وضعیت جلسه به‌روز شد.",
        cancelFailed: "توقف اجرا ناموفق بود",
        batchStopped: "تولید گروهی متوقف شد",
        batchStoppedDescription: "{count} اجرای در انتظار لغو شد.",
        batchStopFailed: "توقف تولید گروهی ناموفق بود",
        syncDone: "همگام‌سازی انجام شد",
        syncDescription:
            "{created} جلسهٔ جدید، {refreshed} به‌روزرسانی، {locked} مورد قفل‌شده دست‌نخورده",
        syncFailed: "همگام‌سازی ناموفق بود",
        created: "جلسه ثبت شد",
        bulkUploadDone: "بارگذاری گروهی انجام شد",
        bulkUploadImported: "{count} مصوبه بارگذاری شد",
        bulkUploadSkipped: "{count} تکراری رد شد",
        bulkUploadFailedCount: "{count} ناموفق",
        bulkUploadFailed: "بارگذاری گروهی ناموفق بود",
        templateSaved: "قالب ذخیره شد.",
        meetingTemplateSaved: "قالب این جلسه ذخیره شد.",
        meetingTemplateCleared:
            "قالب این جلسه پاک شد و از قالب دامنه پیروی می‌کند.",
        templateUploaded: "قالب بارگذاری شد",
        templateUpdated: "قالب به‌روزرسانی شد.",
        templateDeleted: "قالب حذف شد.",
        templateFileReplaced: "فایل قالب جایگزین شد",
        inspectionFrame: "سند تولیدی در جای نشان‌داده‌شده نوشته می‌شود.",
        inspectionDetail: "فقط نام‌های داخل آن پر می‌شوند و سندی ساخته نمی‌شود.",
        buildFailed: "ساخت فایل انجام نشد.",
        buildFailedDescription: "لطفاً دوباره تلاش کنید.",
        resolutionUpdated: "مصوبه به‌روزرسانی شد",
        resolutionUpdateFailed: "ویرایش مصوبه ناموفق بود",
    },
    richText: {
        bold: "توپر",
        italic: "کج",
        underline: "زیرخط",
        heading1: "عنوان ۱",
        heading2: "عنوان ۲",
        quote: "نقل‌قول",
        bulletList: "فهرست نقطه‌ای",
        orderedList: "فهرست شماره‌دار",
        table: "جدول",
        tableTools: "ابزار جدول",
        tableRows: "ردیف‌ها",
        tableColumns: "ستون‌ها",
        tableHeaderRow: "ردیف عنوان",
        tableInsertConfirm: "درج جدول",
        rowAbove: "ردیف بالا",
        rowBelow: "ردیف پایین",
        columnBefore: "ستون قبل",
        columnAfter: "ستون بعد",
        deleteRow: "حذف ردیف",
        deleteColumn: "حذف ستون",
        image: "درج تصویر",
        imageEmpty: "تصویر پیوست‌شده‌ای برای این جلسه ثبت نشده است",
        removeImage: "حذف تصویر",
        resizeImage: "تغییر اندازه تصویر",
        imageWidth: "عرض تصویر",
        imageAlignStart: "راست‌چین",
        imageAlignCenter: "وسط‌چین",
        imageAlignEnd: "چپ‌چین",
        imageEdit: "ویرایش تصویر",
        imageAlt: "متن جایگزین",
        imageReplace: "جایگزین تصویر",
        directionRtl: "راست‌به‌چپ",
        directionLtr: "چپ‌به‌راست",
        clearFormatting: "پاک‌کردن قالب",
        selectionToolbar: "ابزار انتخاب متن",
        link: "درج پیوند",
        unlink: "برداشتن پیوند",
        linkPlaceholder: "نشانی پیوند",
        linkApply: "اعمال",
        undo: "واگرد",
        redo: "ازنو",
        placeholder: "متن صورت‌جلسه را اینجا بنویسید…",
        editorLabel: "ویرایشگر صورت‌جلسه",
    },
} as const;
