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

  forbiddenPage: "لا تملك صلاحية الوصول لهذه الصفحة", // R — §٧
  forbiddenAdmin: "هذه العملية تتطلب صلاحية مسؤول", // R
  signIn: "تسجيل الدخول", // R
} as const
