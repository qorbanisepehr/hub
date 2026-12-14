/**
 * Persian dictionary — the `ai` section, verbatim from the
 * former single-file fa.ts. House rules live in ./index.ts.
 */
export const ai = {
    tabs: {
        providers: "ارائه‌دهنده‌ها",
        models: "مدل‌ها",
        agents: "عامل‌ها",
    },
    drivers: {
        ollama: "Ollama (محلی)",
        openaiCompatible: "سازگار با OpenAI",
        openai: "OpenAI",
        anthropic: "Anthropic",
        gemini: "Gemini",
        openrouter: "OpenRouter",
    },
    capabilities: {
        text: "متن",
        structuredOutput: "خروجی ساختاریافته",
        embeddings: "برداری‌سازی",
        vision: "تصویر",
        transcription: "رونویسی",
    },
    fields: {
        name: "نام",
        driver: "نوع",
        endpoint: "نشانی",
        key: "کلید",
        models: "مدل‌ها",
        provider: "ارائه‌دهنده",
        model: "مدل",
        now: "الان",
        gatewayType: "نوع درگاه",
        gatewayUrl: "نشانی درگاه",
        accessKey: "کلید دسترسی",
        modelName: "نام مدل",
        displayName: "نام نمایشی",
        capabilities: "قابلیت‌ها",
    },
    default: "پیش‌فرض",
    unbound: "بدون اتصال",
    bound: "متصل",
    inheriting: "ارث‌بری",
    keyStored: "ذخیره شده",
    keyNotNeeded: "لازم نیست",
    noKey: "کلید ندارد",
    keyStoredCard: "کلید ذخیره شده",
    modelsCount: "{count} مدل",
    reload: "بازخوانی",
    all: "همه",
    tryAgain: "تلاش دوباره",
    running: "در حال اجرا",
    testConnection: "تست اتصال",
    testing: "در حال تست…",
    addProvider: "افزودن ارائه‌دهنده",
    addModel: "افزودن مدل",
    editModel: "ویرایش مدل",
    deleteModel: "حذف مدل",
    manageModels: "مدیریت مدل‌ها",
    makeDefault: "پیش‌فرض کردن",
    deleteProvider: "حذف ارائه‌دهنده",
    deleteProviderMessage: "آیا از حذف ارائه‌دهنده «{name}» اطمینان دارید؟",
    changeBinding: "تغییر اتصال",
    resetToDefault: "بازگشت به پیش‌فرض",
    runBadge: {
        modelTitle: "مدل: {model}",
        noModelTitle: "مدل اجرا ثبت نشده است",
        queued: "در صف اجرا",
    },
    activityDialog: {
        title: "اجراهای در جریان",
        description:
            "کارهای هوش مصنوعی که همین حالا با حساب شما در حال اجرا هستند — از هر صفحه‌ای که شروع شده باشند.",
        empty: "در این لحظه اجرایی در جریان نیست.",
        since: "از",
        goToMeetingAnalysis: "رفتن به تحلیل جلسه",
        goToMeeting: "دیدن جلسه",
        goToTags: "رفتن به برچسب‌ها",
    },
    agentDialog: {
        title: "اتصال عامل",
        description:
            "کلاس عامل و کلید آن متعلق به دامنه مصرف‌کننده است و از اینجا تغییر نمی‌کنند.",
        inheritProvider: "ارائه‌دهنده پیش‌فرض (بدون اتصال)",
        inheritModel: "مدل پیش‌فرض ارائه‌دهنده",
        providerInheritHint:
            "با تغییر ارائه‌دهنده پیش‌فرض، این عامل هم دنبال آن می‌رود.",
        providerPinnedHint:
            "این عامل همیشه همین ارائه‌دهنده را به کار می‌برد، حتی وقتی پیش‌فرض عوض شود.",
        pickProviderFirst:
            "برای انتخاب مدل، اول یک ارائه‌دهنده انتخاب کنید.",
    },
    providerDialog: {
        editTitle: "ویرایش ارائه‌دهنده",
        editDescription:
            "نام ارائه‌دهنده پس از ایجاد تغییر نمی‌کند؛ کلید ذخیره‌شده هم هرگز به مرورگر بازگردانده نمی‌شود.",
        createDescription:
            "نام، شناسه پایدار ارائه‌دهنده است و در گزارش اجراها ثبت می‌شود. فقط حروف کوچک انگلیسی، عدد، خط تیره و زیرخط.",
        nameInvalid:
            "فقط حروف کوچک انگلیسی، عدد، خط تیره و زیرخط مجاز است",
        urlOllamaHint:
            "خالی گذاشتن یعنی نشانی پیش‌فرض Ollama محلی استفاده می‌شود.",
        urlHostedHint:
            "برای درگاه‌های میزبانی‌شده خالی بگذارید؛ نشانی پیش‌فرض خودشان استفاده می‌شود.",
        urlInvalid: "نشانی باید با http:// یا https:// شروع شود",
        keyStoredPlaceholder:
            "•••••••• (ذخیره شده — برای تغییر، مقدار جدید بنویسید)",
        keyOllamaPlaceholder: "برای Ollama لازم نیست",
        keyKeepHint:
            "خالی گذاشتن این کادر یعنی کلید فعلی دست‌نخورده بماند.",
        clearKeyLabel: "حذف کلید ذخیره‌شده",
        inactiveHint:
            "ارائه‌دهنده غیرفعال در اجرای عامل‌ها استفاده نمی‌شود؛ عامل‌های متصل به آن به ارائه‌دهنده پیش‌فرض برمی‌گردند.",
        makeDefaultHint:
            "پس از ساخت، با دکمهٔ ستاره در فهرست می‌توان این ارائه‌دهنده را پیش‌فرض کرد.",
    },
    modelsDialog: {
        title: "مدل‌های «{name}»",
        description:
            "نامی که خودِ ارائه‌دهنده مدل را با آن می‌شناسد (مثل gpt-oss:20b). اگر هیچ مدلی ثبت نشود، خودِ ارائه‌دهنده مدل پیش‌فرضش را انتخاب می‌کند.",
        empty: "هنوز مدلی برای این ارائه‌دهنده ثبت نشده است",
        deleteModelMessage:
            "آیا از حذف مدل «{name}» اطمینان دارید؟ هر عاملی که به آن متصل است، به مدل پیش‌فرض ارائه‌دهنده برمی‌گردد.",
        capabilitiesLabel: "قابلیت‌ها:",
        capabilitiesNone: "ثبت نشده — یعنی هیچ قابلیتی ادعا نشده است.",
        status: "وضعیت: {state}",
        statusActive: "فعال — در انتخاب‌های اتصال عامل‌ها دیده می‌شود.",
        statusInactive:
            "غیرفعال — ثبت است، اما به هیچ اتصال تازه‌ای پیشنهاد نمی‌شود.",
        formDescription:
            "قابلیت‌ها ثبت می‌شوند تا اتصال یک عامل به مدلی که آن قابلیت را ندارد، پیش از اولین درخواست واقعی گرفته شود.",
        optionalPlaceholder: "اختیاری",
    },
    test: {
        succeeded: "ارتباط برقرار شد",
        succeededWithModel: "ارتباط برقرار شد — مدل {model}",
        failed: "ارتباط با ارائه‌دهنده برقرار نشد.",
    },
    tiles: {
        defaultProvider: "ارائه‌دهنده پیش‌فرض",
        notSet: "تعیین نشده",
        needsDefaultHint:
            "هر عاملی که اتصال ندارد به این ارائه‌دهنده نیاز دارد.",
        activeProviders: "ارائه‌دهنده‌های فعال",
        ofTotal: "{active} از {total}",
        inactiveProviderHint:
            "ارائه‌دهندهٔ غیرفعال از انتخاب‌های تازه کنار گذاشته می‌شود.",
        registeredModels: "مدل‌های ثبت‌شده",
        modelNameHint:
            "نام مدل را همان طور که ارائه‌دهنده می‌شناسد ثبت کنید.",
        boundAgents: "عامل‌های متصل",
        runningNowHint: "{count} اجرا همین حالا در جریان است.",
        inheritRestHint:
            "بقیه ارائه‌دهنده و مدل پیش‌فرض را به ارث می‌برند.",
    },
    providersCard: {
        title: "درگاه‌ها و کلیدهای دسترسی",
        description:
            "هر عاملی که اتصال مشخصی ندارد از ارائه‌دهنده پیش‌فرض استفاده می‌کند؛ خالی بودن کلید برای Ollama محلی حالت درست است، نه نقص.",
        searchPlaceholder: "جستجوی نام یا نشانی…",
        empty: "هنوز ارائه‌دهنده‌ای ثبت نشده است",
    },
    agentsCard: {
        description:
            "عامل‌ها را دامنه‌های مصرف‌کننده تعریف می‌کنند و اینجا فقط به آن‌ها متصل می‌شوند. عامل بدون اتصال، ارائه‌دهنده و مدل پیش‌فرض را به ارث می‌برد",
        nowDefault: " — اکنون «{name}».",
        noDefaultYet: " — و هنوز پیش‌فرضی تعیین نشده است.",
        searchPlaceholder: "جستجوی کلید، عنوان یا کلاس…",
        empty: "هنوز عاملی ثبت نشده است",
    },
    modelsCard: {
        description:
            "یک نام مدل فقط در محدوده ارائه‌دهنده خودش یکتاست؛ پس هر ردیف می‌گوید متعلق به کدام درگاه است. افزودن، ویرایش و حذف از کنار همان ارائه‌دهنده انجام می‌شود.",
        searchPlaceholder: "جستجوی نام مدل یا ارائه‌دهنده…",
        loadFailed: "فهرست مدل‌ها خوانده نشد.",
        emptyNoModels:
            "هنوز مدلی ثبت نشده است. از تب ارائه‌دهنده‌ها، «مدیریت مدل‌ها» را باز کنید.",
        emptyNoMatch: "مدلی با این جستجو پیدا نشد.",
    },
    toasts: {
        providerCreated: "ارائه‌دهنده ثبت شد",
        providerSaved: "تغییرات ذخیره شد",
        providerDeleted: "ارائه‌دهنده حذف شد",
        defaultChanged: "ارائه‌دهنده پیش‌فرض تغییر کرد",
        modelAdded: "مدل افزوده شد",
        modelUpdated: "مدل به‌روزرسانی شد",
        modelDeleted: "مدل حذف شد",
        bindingUpdated: "اتصال عامل به‌روزرسانی شد",
    },
} as const;
