// الأدوار الأربعة وما يملكه كلٌّ منها. المصادقة من naf-id، والأدوار هنا.
export const ROLES = ["employee", "manager", "hr", "admin"] as const
export type Role = (typeof ROLES)[number]

export type Permission =
  | "self" // ملفه وطلباته وبطاقته
  | "team.view" // فريقه المباشر
  | "team.approve" // الموافقة على طلبات فريقه
  | "employees.view" // كل الموظفين
  | "employees.manage" // إضافة الموظفين وتعديلهم
  | "leaves.manage" // أنواع الإجازات والأرصدة والاعتماد النهائي
  | "attendance.manage"
  | "requests.manage"
  | "payroll.manage"
  | "cards.manage" // هوية البطاقات وفئاتها وإشعارات المحفظة
  | "settings.manage" // الإعدادات والصلاحيات
  | "audit.view"

const GRANTS: Record<Role, Permission[]> = {
  employee: ["self"],
  manager: ["self", "team.view", "team.approve"],
  hr: [
    "self",
    "team.view",
    "team.approve",
    "employees.view",
    "employees.manage",
    "leaves.manage",
    "attendance.manage",
    "requests.manage",
    "payroll.manage",
    "cards.manage",
  ],
  admin: [
    "self",
    "team.view",
    "team.approve",
    "employees.view",
    "employees.manage",
    "leaves.manage",
    "attendance.manage",
    "requests.manage",
    "payroll.manage",
    "cards.manage",
    "settings.manage",
    "audit.view",
  ],
}

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value)
}

export function can(role: Role, permission: Permission): boolean {
  return GRANTS[role].includes(permission)
}
