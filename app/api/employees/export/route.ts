import { asc } from "drizzle-orm"

import { can } from "@/lib/auth/roles"
import { getCurrentUser } from "@/lib/auth/session"
import { toCsv } from "@/lib/csv"
import { getDb, schema } from "@/lib/db"
import { EMPLOYEE_COLUMNS } from "@/lib/employee-columns"
import { todayRiyadh } from "@/lib/time"

export async function GET() {
  const user = await getCurrentUser()
  if (!user || !can(user.role, "employees.manage")) return new Response(null, { status: 403 })

  const db = getDb()
  const [employees, departments] = await Promise.all([
    db.select().from(schema.employees).orderBy(asc(schema.employees.employeeNo)),
    db.select().from(schema.departments),
  ])
  const dept = new Map(departments.map((d) => [d.id, d.nameAr]))
  const noById = new Map(employees.map((e) => [e.id, e.employeeNo]))

  const rows = employees.map((e) => [
    e.employeeNo, e.email, e.nameAr, e.nameEn, e.titleAr, e.titleEn,
    e.departmentId ? dept.get(e.departmentId) : "",
    e.managerId ? noById.get(e.managerId) : "",
    e.mobile, e.workPhone, e.nationality, e.idType, e.idNumber, e.idExpiry,
    e.passportNo, e.passportExpiry, e.birthDate, e.gender, e.hireDate,
    e.contractType, e.contractEnd, e.iban, e.bankName,
  ])
  return new Response(toCsv([[...EMPLOYEE_COLUMNS], ...rows]), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="employees-${todayRiyadh()}.csv"`,
      "cache-control": "no-store",
    },
  })
}
