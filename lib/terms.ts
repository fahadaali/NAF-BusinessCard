// كل نصّ يظهر للمستخدم يمرّ من هنا.
//
// R = مسجَّل في naf-terms.md (v1.74.1) ويُنقل حرفياً.
// P = مقترح لم يُسجَّل بعد — مدرج في audit/registry-proposals.md ولا يُدمج
//     الفرع قبل تسجيله في fahadaali/naf-ui. لا تُضف نصّاً هنا دون أحد الوسمين.

export const T = {
  platformName: "الموارد البشرية", // P

  nav: {
    home: "الرئيسية", // R
    profile: "الملف الشخصي", // R
    settings: "الإعدادات", // R
    auditLog: "سجلّ التدقيق", // R
    usersAndPermissions: "المستخدمون والصلاحيات", // R
    reports: "التقارير", // R
    employees: "الموظفون", // P
    departments: "الأقسام", // P
    leaves: "الإجازات", // P
    attendance: "الحضور والانصراف", // P
    requests: "الطلبات", // P
    approvals: "الموافقات", // P
    payroll: "الرواتب", // P
    payslips: "قسائم الرواتب", // P
    myCard: "بطاقتي", // P
    cards: "بطاقات العمل", // P
    cardScan: "مسح بطاقة", // P
  },

  navGroups: {
    self: "خدماتي", // P
    people: "الموظفون", // P
    operations: "العمليات", // P
    system: "النظام", // R — مجموعة «system»
  },

  roles: {
    employee: "موظف", // P
    manager: "مدير", // P
    hr: "الموارد البشرية", // P
    admin: "مسؤول", // R
  },

  denied: {
    title: "تعذّر الدخول", // R
    inactive: "عضويتك في هذه المنصة معطّلة. راجع مسؤول المنصة.", // R
    not_member: "لا تملك صلاحية الوصول لهذه المنصة", // R
    bad_state: "انتهت جلسة دخولك. سجّل الدخول من جديد", // R
    auth_failed: "تعذّر التحقق من دخولك. أعد المحاولة.", // R
  },

  status: {
    pending: "قيد المراجعة", // R
    approved: "معتمد", // R
    rejected: "مرفوض", // R
    draft: "مسودة", // R
    active: "نشط", // R
    disabled: "معطّل", // R
    cancelled: "ملغى", // P — أيقونة Ban مقترحة
    closed: "مقفل", // P — مسير مقفل لا يُعدَّل؛ أيقونة Lock مقترحة
    terminated: "منتهية خدمته", // P
  },

  actions: {
    save: "حفظ", // R
    cancel: "إلغاء", // R
    edit: "تعديل", // R
    add: "إضافة", // R
    create: "إنشاء", // R
    search: "بحث", // R
    filter: "تصفية", // R
    send: "إرسال", // R
    confirm: "تأكيد", // R
    close: "إغلاق", // R
    back: "رجوع", // R
    upload: "رفع", // R
    download: "تنزيل", // R
    print: "طباعة", // R
    export: "تصدير", // R
    import: "استيراد", // R
    copy: "نسخ", // R
    share: "مشاركة", // R
    approve: "اعتماد", // R
    reject: "رفض", // R
    enable: "تفعيل", // R
    disable: "تعطيل", // R
    preview: "معاينة", // R
    generate: "توليد", // R
    chooseFile: "اختيار ملف", // R
    downloadTemplate: "تنزيل قالب الاستيراد", // R
    retry: "إعادة المحاولة", // R
    delete: "حذف", // R
  },

  success: {
    saved: "تم الحفظ", // R
    sent: "تم الإرسال", // R
    updated: "تم التحديث", // R
    created: "تم الإنشاء", // R
    permissionUpdated: "تم تحديث الصلاحية", // R
    userEnabled: "تم تفعيل المستخدم", // R
    userDisabled: "تم تعطيل المستخدم", // R
  },

  errors: {
    required: "هذا الحقل مطلوب", // R
    email: "أدخل بريداً إلكترونياً صحيحاً", // R
    network: "تعذّر الاتصال. تحقق من الشبكة وأعد المحاولة", // R
    server: "حدث خطأ في النظام. أعد المحاولة بعد قليل", // R
    lastAdmin: "لا بد من مسؤول واحد على الأقل", // R
    fileTooLarge: "حجم الملف يتجاوز الحد المسموح", // R
    unsupportedDoc: "صيغة الملف غير مدعومة. الصيغ المقبولة: PDF وPNG وJPEG", // R-نمط
    unsupportedImage: "صيغة الصورة غير مدعومة. الصيغ المقبولة: PNG وJPEG", // R-نمط
    notFound: "الصفحة غير موجودة", // R
    reportRoleFailed: "تغيّرت الصلاحية في هذه المنصة، ولم يبلغ التغيّرُ المركزَ. أعد المحاولة", // R
    reportRevokeFailed: "سُحب الوصول في هذه المنصة، ولم يبلغ السحبُ المركزَ. أعد المحاولة", // R
    reportGrantFailed: "مُنح الوصول في هذه المنصة، ولم يبلغ المنحُ المركزَ. أعد المحاولة", // R
  },

  loading: {
    loading: "جارٍ التحميل", // R
    saving: "جارٍ الحفظ", // R
    sending: "جارٍ الإرسال", // R
    approving: "جارٍ الاعتماد", // R
    uploading: "جارٍ الرفع", // R
    importing: "جارٍ الاستيراد", // R
    generating: "جارٍ التوليد", // R
  },

  empty: {
    noResults: "لا نتائج مطابقة لبحثك. جرّب كلمات أخرى.", // R
    auditLog: "السجلّ فارغ. تظهر هنا أحداث النظام أولاً بأول.", // R
    members: "لا أعضاء بعد. يظهر العضو هنا بعد أول دخول له.", // R
  },

  members: {
    title: "المستخدمون والصلاحيات", // R
    description: "العضوية تأتي من نظام الدخول الموحّد، والصلاحية تُقرّر هنا", // R
    listTitle: "أعضاء المنصة", // R
    revoke: "سحب الوصول", // R
    grant: "منح", // R — §١١ نظير «سحب»
    noEmployee: "لا سجلّ موظف بهذا البريد", // P
    colName: "الاسم", // P — تحقّق من §٢ «تسميات الحقول والأعمدة»
    colEmail: "البريد الإلكتروني", // P
    colRole: "الصلاحية", // R
    colStatus: "الحالة", // R
    colLastSeen: "آخر دخول", // P
  },

  fields: {
    fromDate: "من تاريخ", // R
    toDate: "إلى تاريخ", // R
    type: "النوع", // R
    details: "التفاصيل", // R
    net: "الصافي", // R
    mobile: "رقم الجوال", // R
    idNumber: "رقم الهوية", // R
    notes: "الملاحظات", // R
    status: "الحالة", // R
    title: "العنوان", // R
    createdAt: "تاريخ الإنشاء", // R
    lastUpdated: "آخر تحديث", // R
    allStatuses: "كل الحالات", // R
    allTypes: "كل الأنواع", // R
    you: "أنت", // R
    basicInfo: "المعلومات الأساسية", // R
    profilePicture: "الصورة الشخصية", // R
  },

  auditCols: {
    time: "الوقت", // P
    actor: "المنفّذ", // P
    action: "الإجراء", // P
    entity: "السجلّ", // P
  },

  employee: {
    listTitle: "الموظفون", // P
    add: "إضافة موظف", // P — على نمط «إضافة محتوى»
    searchPlaceholder: "البحث عن موظف", // R-نمط — «البحث عن ‹مفرد›» §٢
    empty: "لم تُضِف أي موظف بعد. ابدأ بإضافة أول موظف.", // R-نمط — §٤ «لا عملاء بعد»
    added: "تمت إضافة الموظف", // R-نمط — «تمت إضافة المستخدم»
    allDepartments: "كل الأقسام", // R-نمط — «كل الأنواع»
    sections: {
      basic: "المعلومات الأساسية", // R
      job: "المعلومات الوظيفية", // P
      identity: "الهوية والإقامة", // P
      contract: "العقد", // P
      bank: "الحساب البنكي", // P
      salary: "الراتب", // P
      documents: "المستندات", // P
    },
    f: {
      employeeNo: "الرقم الوظيفي", // P
      nameAr: "الاسم بالعربية", // P
      nameEn: "الاسم بالإنجليزية", // P
      email: "البريد الإلكتروني", // P
      titleAr: "المسمى الوظيفي", // P — ورد في السجلّ مرتين، تحقّق
      titleEn: "المسمى الوظيفي بالإنجليزية", // P
      department: "القسم", // P
      manager: "المدير المباشر", // P
      shift: "الدوام", // P
      mobile: "رقم الجوال", // R
      workPhone: "هاتف العمل", // P
      nationality: "الجنسية", // P
      idType: "نوع الهوية", // P
      idNumber: "رقم الهوية", // R
      idExpiry: "تاريخ انتهاء الهوية", // P
      passportNo: "رقم الجواز", // P
      passportExpiry: "تاريخ انتهاء الجواز", // P
      birthDate: "تاريخ الميلاد", // P
      gender: "الجنس", // P
      hireDate: "تاريخ التعيين", // P
      contractType: "نوع العقد", // P
      contractEnd: "تاريخ انتهاء العقد", // P
      status: "الحالة", // R
      iban: "رقم الآيبان", // P
      bankName: "اسم البنك", // P
      gosiApplicable: "مشمول بالتأمينات الاجتماعية", // P
      photo: "الصورة الشخصية", // R
      cardCategory: "فئة البطاقة", // P
    },
    opt: {
      national: "هوية وطنية", // P
      iqama: "إقامة", // P
      male: "ذكر", // P
      female: "أنثى", // P
      fixed: "محدد المدة", // P
      indefinite: "غير محدد المدة", // P
      none: "بدون", // P — قارن «بدون حملة» R
    },
    salary: {
      basic: "الراتب الأساسي", // P
      housing: "بدل السكن", // P
      transport: "بدل النقل", // P
      other: "بدلات أخرى", // P
      total: "إجمالي الراتب", // P
      effectiveFrom: "يسري من", // P
    },
    docs: {
      kind: "نوع المستند", // P
      id: "الهوية", // P
      passport: "الجواز", // P
      contract: "العقد", // P
      certificate: "شهادة", // P
      other: "أخرى", // P
      expiresOn: "تاريخ الانتهاء", // P
      empty: "لم تُرفع أي وثيقة بعد. ابدأ برفع أول وثيقة.", // R
      uploaded: "تم الرفع", // R-نمط
    },
    import: {
      title: "استيراد الموظفين", // P
      hint: "ملف CSV على قالب الاستيراد. يُطابَق الموظف برقمه الوظيفي: الموجود يُحدَّث والجديد يُضاف.", // P
      done: (created: string, updated: string) => `تم الاستيراد — ${created} موظفاً جديداً، و${updated} محدَّثاً`, // R-نمط
      noValidRow: "لا صفّ صالحاً في الملف. الرقم الوظيفي والبريد والاسم بالعربية إلزامية في كل صفّ.", // R-نمط
      unreadable: "تعذّرت قراءة الملف. تأكّد أنه على قالب الاستيراد ثم أعد المحاولة.", // R
      unsupported: "صيغة الملف غير مدعومة. الصيغة المقبولة: CSV", // R-نمط
      rowError: (row: string, reason: string) => `السطر ${row}: ${reason}`, // R — «السطر ‹الرقم›: ‹السبب›»
    },
    errors: {
      duplicateEmail: "البريد مسجّل لموظف آخر", // P
      duplicateNo: "الرقم الوظيفي مسجّل لموظف آخر", // P
    },
  },

  departments: {
    title: "الأقسام", // P
    add: "إضافة قسم", // P
    name: "اسم القسم", // P
    head: "رئيس القسم", // P
    parent: "القسم الأعلى", // P
    count: "عدد الموظفين", // P
    empty: "لم تُضِف أي قسم بعد. ابدأ بإضافة أول قسم.", // R-نمط
  },

  approvals: {
    title: "الموافقات", // P — انظر nav.approvals
    description: "الطلبات التي تنتظر قرارك", // P
    empty: "لا شيء ينتظر قرارك. تصل هنا طلبات فريقك فور تقديمها.", // P — §٤
    requester: "مقدّم الطلب", // R
    subject: "الطلب", // R — «Request | طلب»
    submittedAt: "تاريخ التقديم", // P
    step: "المرحلة", // P
    note: "ملاحظة المراجع", // R
    stepManager: "المدير المباشر", // P
    stepHr: "الموارد البشرية", // P
    approved: "تم الاعتماد", // R-نمط — «تم الاعتماد والرفع…»
    rejected: "تم الرفض", // R — حالة «rejected» في §الفرص
    alreadyDecided: "بُتّ في هذا الطلب قبل قليل. حدّث الصفحة لترى حاله.", // P
    notYours: "هذه المرحلة لغيرك. حدّث الصفحة لترى ما ينتظرك.", // P
    trail: "مسار الاعتماد", // P
  },

  requests: {
    title: "الطلبات", // P
    new: "طلب جديد", // P
    type: "نوع الطلب", // P
    addressee: "الجهة الموجَّه إليها", // P
    addresseeHint: "اتركها فارغة ليُوجَّه الخطاب إلى من يهمه الأمر", // P
    details: "التفاصيل", // R
    mine: "طلباتي", // P
    all: "كل الطلبات", // P
    empty: "لم تقدّم أي طلب بعد. ابدأ بطلبك الأول.", // R-نمط
    allEmpty: "لا طلبات بعد. يظهر هنا كل طلب يقدّمه موظف.", // R-نمط — §٤ «لا أعضاء بعد…»
    types: "أنواع الطلبات", // P
    addType: "إضافة نوع", // R-نمط — «إضافة ‹مفرد›»
    kind: "الصنف", // P
    kindLetter: "خطاب", // P
    kindGeneral: "طلب داخلي", // P
    template: "قالب الخطاب", // P
    templateHint: (vars: string) => `المتغيّرات: ${vars}`, // P
    chain: "مسار الاعتماد", // P
    chainManagerHr: "المدير المباشر ثم الموارد البشرية", // P
    chainHr: "الموارد البشرية وحدها", // P
    chainManager: "المدير المباشر وحده", // P
    active: "مفعّل", // R — حالة
    cancelled: "تم إلغاء الطلب", // R-نمط — «تم ‹المصدر›»
    cancelRequest: "إلغاء الطلب", // P
    letter: "الخطاب", // P
  },

  letters: {
    toWhom: "إلى من يهمه الأمر", // P
    ref: "الرقم المرجعي", // P
    issuedAt: "تاريخ الإصدار", // P
    verifyHint: "للتحقق من صحة هذا الخطاب امسح الرمز أو افتح الرابط:", // P
  },

  verify: {
    title: "التحقق من خطاب", // P
    valid: "خطابٌ صحيح صادر من شركة ناف القانونية", // P — الاسم كما في §«رابط التنزيل»
    invalid: "لا خطاب بهذا الرقم المرجعي. تحقّق من الرقم كما ورد في الخطاب.", // P
    holder: "صاحب الخطاب", // P
    type: "نوع الخطاب", // P
  },

  leaves: {
    title: "الإجازات", // P
    new: "طلب إجازة", // P
    type: "نوع الإجازة", // P
    reason: "السبب", // P
    attachment: "المستند المؤيد", // P
    days: "الأيام", // P
    period: "المدة", // P
    balanceTitle: (year: string) => `رصيد الإجازة السنوية ${year}`, // P
    entitled: "المستحق", // P
    carried: "المرحَّل والتعديلات", // P
    used: "المستخدم", // P
    pending: "قيد المراجعة", // R — حالة
    available: "المتاح", // P
    sickUsed: "أيام الإجازة المرضية في سنتها", // P
    mine: "إجازاتي", // P
    empty: "لم تطلب أي إجازة بعد. ابدأ بطلب إجازتك الأولى.", // R-نمط
    types: "أنواع الإجازات", // P
    holidays: "العطلات الرسمية", // P
    balances: "الأرصدة", // P
    team: "غياب الفريق", // P
    teamHint: "الإجازات المعتمدة وقيد المراجعة خلال الأيام الثلاثين القادمة", // P
    teamEmpty: "لا غياب في فريقك خلال الأيام الثلاثين القادمة.", // P
    legalRef: "السند النظامي", // R
    kind: {
      annual: "رصيد سنوي", // P
      event: "لكل واقعة", // P
      sick: "أدوار المرضية", // P
      once: "مرة في الخدمة", // P
      open: "بلا رصيد", // P
    },
    f: {
      nameAr: "الاسم", // P
      annualDays: "المدة بالأيام", // P
      seniorDays: "المدة بعد سنوات الخدمة", // P
      seniorAfterYears: "سنوات الخدمة للمدة الأعلى", // P
      maxPerRequest: "الحد الأقصى للطلب", // P
      minServiceYears: "أقل مدة خدمة بالسنوات", // P
      paid: "بأجر", // P
      requiresAttachment: "يتطلب مستنداً مؤيداً", // P
      active: "مفعّل", // R
    },
    holiday: {
      name: "اسم العطلة", // P
      date: "التاريخ", // R-نمط
      add: "إضافة عطلة", // R-نمط
      empty: "لم تُضِف أي عطلة رسمية بعد. ابدأ بعطلات هذا العام.", // R-نمط
      hint: "تُحتسب أيام الإجازة بالتقويم، والعطلة الرسمية داخل الإجازة السنوية تمدّدها ولا تُخصم منها.", // P
    },
    adjust: {
      title: "تعديل الرصيد", // P
      days: "الأيام", // P
      hint: "رقم موجب للإضافة وسالب للخصم، ويُسجَّل في سجلّ التدقيق", // P
      done: "تم تعديل الرصيد", // R-نمط
    },
    errors: {
      range: "تاريخ النهاية قبل تاريخ البداية. صحّح التاريخين.", // P
      noDays: "لا يوم إجازة في هذه المدة، فكلها عطلات رسمية. غيّر التاريخين.", // P
      gender: "هذا النوع لا ينطبق على ملفك. اختر نوعاً آخر.", // P
      service: (years: string) => `يُستحق هذا النوع بعد ${years} سنة خدمة متصلة.`, // P
      once: "يُمنح هذا النوع مرة واحدة في الخدمة، وقد مُنح.", // P
      maxPerRequest: (max: string) => `الحد الأقصى لهذا النوع ${max} يوماً. قلّل الأيام.`, // P
      balance: (available: string) => `المتاح من رصيدك ${available} يوماً. قلّل الأيام.`, // P
      sickExhausted: (remaining: string) => `المتبقي من الإجازة المرضية في سنتها ${remaining} يوماً. قلّل الأيام.`, // P
      overlap: "تتداخل المدة مع إجازة أخرى لك. غيّر التاريخين.", // P
      attachment: "أرفق المستند المؤيد لهذا النوع.", // P
      duplicateHoliday: "هذا التاريخ مضاف عطلةً من قبل.", // P
    },
  },

  forbiddenPage: "لا تملك صلاحية الوصول لهذه الصفحة", // R — §٧
  forbiddenAdmin: "هذه العملية تتطلب صلاحية مسؤول", // R
  signIn: "تسجيل الدخول", // R
} as const
