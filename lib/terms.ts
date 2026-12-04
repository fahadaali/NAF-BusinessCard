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

  forbiddenPage: "لا تملك صلاحية الوصول لهذه الصفحة", // R — §٧
  forbiddenAdmin: "هذه العملية تتطلب صلاحية مسؤول", // R
  signIn: "تسجيل الدخول", // R
} as const
