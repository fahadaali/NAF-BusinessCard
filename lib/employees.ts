import "server-only"
import { asc, eq, or } from "drizzle-orm"

import type { CurrentUser } from "@/lib/auth/session"
import { can } from "@/lib/auth/roles"
import { getDb, schema } from "@/lib/db"

export type Employee = typeof schema.employees.$inferSelect

/** خيارات القوائم المنسدلة في نموذج الموظف. */
export async function employeeFormOptions(exceptId?: string, currentManagerId?: string | null) {
  const db = getDb()
  const [departments, employees, shifts, categories] = await Promise.all([
    db.select().from(schema.departments).orderBy(asc(schema.departments.nameAr)),
    db
      .select({ id: schema.employees.id, nameAr: schema.employees.nameAr })
      .from(schema.employees)
      // المدير الحالي يبقى خياراً وإن عُطّل، فلا يُمحى بحفظ النموذج لسببٍ آخر
      .where(currentManagerId ? or(eq(schema.employees.status, "active"), eq(schema.employees.id, currentManagerId)) : eq(schema.employees.status, "active"))
      .orderBy(asc(schema.employees.nameAr)),
    db.select().from(schema.shifts),
    db.select().from(schema.cardCategories).orderBy(asc(schema.cardCategories.sortOrder)),
  ])
  return {
    departments: departments.map((d) => ({ id: d.id, label: d.nameAr })),
    managers: employees.filter((e) => e.id !== exceptId).map((e) => ({ id: e.id, label: e.nameAr })),
    shifts: shifts.map((s) => ({ id: s.id, label: s.name })),
    categories: categories.map((c) => ({ id: c.id, label: c.nameAr })),
  }
}

/** هل يرى المستخدم ملف هذا الموظف؟ الموارد البشرية الكل، والمدير فريقه المباشر، والموظف نفسه. */
export function canViewEmployee(user: CurrentUser, employee: Employee): boolean {
  if (employee.id === user.employee.id) return true
  if (can(user.role, "employees.view")) return true
  return can(user.role, "team.view") && employee.managerId === user.employee.id
}
