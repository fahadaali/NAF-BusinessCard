import "server-only"
import { and, asc, eq, gte, inArray, lte } from "drizzle-orm"

import type { CurrentUser } from "@/lib/auth/session"
import { can } from "@/lib/auth/roles"
import { getDb, schema } from "@/lib/db"
import { dayStatus, type DayStatus } from "@/lib/attendance"
import { onLeaveIds } from "@/lib/attendance-close"

type Employee = { id: string; nameAr: string; employeeNo: string; shiftId: string | null; hireDate: string | null }
type Record = typeof schema.attendanceRecords.$inferSelect

/** من يراه المستخدم في التقرير: الموارد البشرية الجميع، والمدير فريقه المباشر. */
export async function reportScope(user: CurrentUser): Promise<Employee[]> {
  const all = can(user.role, "attendance.manage") || can(user.role, "employees.view")
  return getDb()
    .select({
      id: schema.employees.id,
      nameAr: schema.employees.nameAr,
      employeeNo: schema.employees.employeeNo,
      shiftId: schema.employees.shiftId,
      hireDate: schema.employees.hireDate,
    })
    .from(schema.employees)
    .where(and(eq(schema.employees.status, "active"), all ? undefined : eq(schema.employees.managerId, user.employee.id)))
    .orderBy(asc(schema.employees.nameAr))
}

export interface DayRow {
  employee: Employee
  record: Record | null
  /** حال اليوم: من السجلّ إن وُجد، وإلا محسوبةً. اليوم الجاري بلا سجلّ لا يُحكم عليه بغياب بعد. */
  status: DayStatus | null
}

export async function dayReport(employees: Employee[], date: string, today: string): Promise<DayRow[]> {
  const db = getDb()
  const ids = employees.map((e) => e.id)
  if (!ids.length) return []
  const [records, holiday, shifts, leave] = await Promise.all([
    db
      .select()
      .from(schema.attendanceRecords)
      .where(and(eq(schema.attendanceRecords.date, date), inArray(schema.attendanceRecords.employeeId, ids))),
    db.query.holidays.findFirst({ where: eq(schema.holidays.date, date) }),
    db.select().from(schema.shifts),
    onLeaveIds(db, date, ids),
  ])
  const byEmployee = new Map(records.map((r) => [r.employeeId, r]))
  const shiftById = new Map(shifts.map((s) => [s.id, s]))
  const fallback = shifts.find((s) => s.isDefault === 1) ?? { workDays: "[0,1,2,3,4]" }

  return employees
    .filter((e) => !e.hireDate || e.hireDate <= date)
    .map((e) => {
      const record = byEmployee.get(e.id) ?? null
      if (record) return { employee: e, record, status: record.status as DayStatus }
      if (date > today) return { employee: e, record, status: null }
      const shift = (e.shiftId && shiftById.get(e.shiftId)) || fallback
      const status = dayStatus(date, shift, { holiday: Boolean(holiday), onLeave: leave.has(e.id), hasRecord: false })
      return { employee: e, record, status: status === "absent" && date === today ? null : status }
    })
}

export interface MonthRow {
  employee: Employee
  present: number
  absent: number
  leave: number
  late: number
  early: number
  outside: number
}

/** ملخص شهرٍ من السجلات المكتوبة (ومنها ما كتبه الإقفال اليومي). */
export async function monthReport(employees: Employee[], month: string): Promise<MonthRow[]> {
  const ids = employees.map((e) => e.id)
  if (!ids.length) return []
  const records = await getDb()
    .select()
    .from(schema.attendanceRecords)
    .where(
      and(
        inArray(schema.attendanceRecords.employeeId, ids),
        gte(schema.attendanceRecords.date, `${month}-01`),
        lte(schema.attendanceRecords.date, `${month}-31`),
      ),
    )
  const rows = new Map<string, MonthRow>(
    employees.map((e) => [e.id, { employee: e, present: 0, absent: 0, leave: 0, late: 0, early: 0, outside: 0 }]),
  )
  for (const r of records) {
    const row = rows.get(r.employeeId)
    if (!row) continue
    if (r.status === "present") row.present++
    else if (r.status === "absent") row.absent++
    else if (r.status === "leave") row.leave++
    row.late += r.lateMinutes
    row.early += r.earlyMinutes
    if (r.inOutside || r.outOutside) row.outside++
  }
  return [...rows.values()]
}
