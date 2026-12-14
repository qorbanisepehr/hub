/**
 * Persian dictionary — the `cv` section, verbatim from the
 * former single-file fa.ts. House rules live in ./index.ts.
 */
export const cv = {
    /** The record's workflow state (badges, filters, lifecycle events). */
    status: {
        draft: "پیش‌نویس",
        submitted: "ارسال شده",
        approved: "تأیید شده",
        rejected: "رد شده",
    },
    /** The wizard's nine steps; labels also title section cards, read views and the validation summary. */
    steps: {
        personal: "مشخصات فردی",
        personalDescription: "اطلاعات شخصی و شناسایی",
        contact: "اطلاعات تماس",
        contactDescription: "تلفن، ایمیل و آدرس",
        education: "سوابق تحصیلی",
        educationDescription: "مدارک و سوابق تحصیلی",
        workExperience: "سوابق شغلی",
        workExperienceDescription: "تجربیات کاری قبلی",
        skills: "مهارت‌ها",
        skillsDescription: "زبان‌ها و مهارت‌های نرم‌افزاری",
        training: "آموزشی و تحقیقاتی",
        trainingDescription: "دوره‌ها و پژوهش‌ها",
        additional: "اطلاعات تکمیلی",
        additionalDescription: "علایق، ارجاعات و نقاط قوت",
        documents: "بارگذاری مدارک",
        documentsDescription: "رزومه و مدارک پیوست",
        summary: "خلاصه و تأیید",
        summaryDescription: "بررسی و ارسال نهایی",
    },
    /** Document categories (upload fields, requirement checks, resume view). */
    docs: {
        resume: "رزومه",
        resumeRequired: "رزومه (الزامی)",
        coverLetter: "نامه معرفی",
        personnelPhoto: "تصویر پرسنلی",
        personnelPhotoOptional: "تصویر پرسنلی (اختیاری)",
        otherDocuments: "سایر مدارک",
        description:
            "رزومه الزامی است؛ نامه معرفی و سایر مدارک اختیاری‌اند. فرمت‌های مجاز: PDF، JPEG، PNG، WebP.",
    },
    /** Field labels shared across the wizard sections, read views and detail pages. */
    fields: {
        firstName: "نام",
        lastName: "نام خانوادگی",
        fullName: "نام و نام خانوادگی",
        email: "ایمیل",
        emailOptional: "ایمیل (اختیاری)",
        mobile: "موبایل",
        mobileNumber: "شماره موبایل",
        nationalId: "کد ملی",
        gender: "جنسیت",
        birthDate: "تاریخ تولد",
        birthCertificateNumber: "شماره شناسنامه",
        maritalStatus: "وضعیت تأهل",
        status: "وضعیت",
        phone: "تلفن",
        relationship: "رابطه",
        workplacePhone: "تلفن محل کار",
        references: "معرف‌ها",
        fromDate: "از تاریخ",
        toDate: "تا تاریخ",
        version: "نسخه",
        versionBadge: "نسخه {n}",
        createdAt: "تاریخ ایجاد",
        updatedAt: "آخرین به‌روزرسانی",
        hobbies: "علاقه‌مندی‌ها و سرگرمی‌ها",
        strengthsAndImprovements: "نقاط قوت و زمینه‌های قابل بهبود",
    },
    /** The public start page (identity + OTP) and its inline schema messages. */
    start: {
        title: "رزومه",
        description:
            "لطفاً اطلاعات زیر را تکمیل کنید تا رزومه برای شما ایجاد شود.",
        verifyMobileTitle: "تأیید شماره موبایل",
        contactInfo: "اطلاعات تماس",
        mobileVerified: "شماره موبایل تأیید شد.",
        otpDescription:
            "کد تأیید ۶ رقمی به شماره موبایل شما ارسال شد. لطفاً کد را وارد کنید.",
        submit: "شروع تکمیل رزومه",
        requiredFirstName: "نام الزامی است",
        requiredLastName: "نام خانوادگی الزامی است",
        invalidEmail: "فرمت ایمیل نامعتبر است",
        requiredMobile: "شماره موبایل الزامی است",
        invalidMobile:
            "فرمت شماره موبایل نامعتبر است (مثال: ۰۹۱۲۱۲۳۴۵۶۷)",
        maxChars100: "حداکثر ۱۰۰ کاراکتر",
        maxChars255: "حداکثر ۲۵۵ کاراکتر",
        maxChars15: "حداکثر ۱۵ کاراکتر",
    },
    /** The candidate-facing form page chrome. */
    form: {
        accessDescription:
            "برای ادامه تکمیل رزومه، کد تأیید به شماره موبایل صاحب رزومه ارسال می‌شود.",
        shareTitle: "رزومه",
        shareText: "لطفاً فرم رزومه را تکمیل کنید.",
        loadErrorTitle: "خطا در بارگذاری رزومه",
        notFound: "رزومه مورد نظر یافت نشد.",
    },
    /** The HR-facing bank list page. */
    bank: {
        listTitle: "لیست رزومه‌ها",
        unit: "رزومه",
        heading: "بانک رزومه",
        headingDescription:
            "همه رزومه‌های داوطلبان (قابل فیلتر بر اساس وضعیت، تأیید موبایل/ایمیل و تاریخ)",
        searchPlaceholder: "جستجوی رزومه...",
        mobileVerified: "تأیید موبایل",
        emailVerified: "تأیید ایمیل",
    },
    /** The HR-facing detail page. */
    detail: {
        notFound: "رزومه مورد نظر یافت نشد",
        approveToast: "رزومه تأیید شد.",
        rejectToast: "رزومه رد شد.",
        questionnaireCreated: "پرسشنامه پیش‌نویس ایجاد شد و رزومه تأیید شد.",
        createQuestionnaire: "ایجاد پرسشنامه",
        shareQuestionnaire: "اشتراک‌گذاری پرسشنامه",
        rejectDescription:
            "رزومه به وضعیت «رد شده» منتقل می‌شود و تا زمان ویرایش مجدد توسط داوطلب در بانک رزومه مشخص می‌ماند. دلیل رد الزامی است.",
        reason: "دلیل",
        reasonPlaceholder: "مثلاً: اطلاعات ناقص است",
        approvedBy: "تأیید توسط {name}",
        share: "اشتراک‌گذاری",
    },
    /** Lifecycle actions — event labels, buttons and dialog titles share these words. */
    actions: {
        submit: "ارسال رزومه",
        approve: "تأیید رزومه",
        reject: "رد رزومه",
        view: "مشاهده",
        downloadResume: "دانلود رزومه",
        refresh: "بازخوانی",
        history: "تاریخچه",
    },
    /** The lifecycle timeline modal and the feedback menu. */
    lifecycle: {
        title: "چرخه حیات رزومه",
        empty: "سابقه‌ای ثبت نشده است",
        version: "نسخه {n}",
        byUser: "توسط {name}",
        reason: "دلیل: {reason}",
        feedback: "بازخورد",
        feedbackEmpty: "بازخوردی ثبت نشده است",
    },
    /** The wizard's navigation, guards and submit chrome. */
    wizard: {
        mobileUnverified: "شماره موبایل تأیید نشده است.",
        emailUnverified: "ایمیل تأیید نشده است.",
        reviewStepLabel: "خلاصه و تأیید",
        submitSuccess: "رزومه با موفقیت ارسال شد.",
        submitError: "خطا در ارسال رزومه",
        prevStep: "مرحله قبل",
        nextStep: "مرحله بعد",
        finalSubmit: "ثبت نهایی",
        mobileUnverifiedNote: "موبایل تأیید نشده • ",
        emailUnverifiedNote: "ایمیل تأیید نشده • ",
        requiredIncomplete: "همه فیلدهای الزامی باید تکمیل شوند",
    },
    /** The review step and the read-only views' chrome. */
    review: {
        title: "خلاصه و تأیید اطلاعات",
        description:
            "لطفاً اطلاعات وارد شده را بررسی کنید و در صورت صحت، کدهای تأیید را دریافت و وارد کرده و رزومه را ارسال کنید.",
        verificationTitle: "وضعیت تأیید",
        verified: "تأیید شده",
        unverified: "تأیید نشده",
        allDocuments: "همه مدارک بارگذاری شده",
        uploadedResume: "رزومه بارگذاری شده",
    },
    /** The post-submit success page. */
    success: {
        title: "رزومه ارسال شد",
        description:
            "رزومه شما با موفقیت ثبت شد. کارشناسان ما پس از بررسی با شما تماس خواهند گرفت.",
        backHome: "صفحه اصلی",
        previewTitle: "پیش‌نمایش رزومه",
    },
    /** Zod messages of the cv schemas (the start page's inline schema lives in start.*). */
    validation: {
        required: "این فیلد الزامی است.",
        maxChars50: "حداکثر ۵۰ کاراکتر.",
        maxChars100: "حداکثر ۱۰۰ کاراکتر.",
        maxChars1000: "حداکثر ۱۰۰۰ کاراکتر.",
        genderRequired: "جنسیت الزامی است.",
        maritalStatusRequired: "وضعیت تأهل الزامی است.",
        militaryStatusValueRequired: "وضعیت خدمت الزامی است.",
        birthPlaceRequired: "محل تولد الزامی است.",
        militaryStatusRequired: "وضعیت نظام وظیفه الزامی است.",
        firstNameRequired: "نام الزامی است.",
        lastNameRequired: "نام خانوادگی الزامی است.",
        birthDateRequired: "تاریخ تولد الزامی است.",
        minAge18: "حداقل سن الزامی ۱۸ سال است.",
        fullNameRequired: "نام و نام خانوادگی الزامی است.",
        relationshipRequired: "رابطه الزامی است.",
        workplacePhoneRequired: "تلفن محل کار الزامی است.",
        disabilityTypeRequired: "نوع معلولیت الزامی است.",
        physicalConditionInvalid: "وضعیت جسمانی انتخاب‌شده معتبر نیست.",
        disabilityTypeInvalid: "نوع معلولیت انتخاب‌شده معتبر نیست.",
    },
} as const;
