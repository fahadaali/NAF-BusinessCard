// الإقفال اليومي: يكتب لكل موظف نشط بلا تسجيل حاله في يومٍ مضى.
// يأخذ قاعدة البيانات معاملاً فيعمل من cron في worker.ts ومن صفحة التقرير.
// الاستيراد نسبيّ عن قصد: يُحزم مع worker.ts خارج Next.
import { and, eq, gte, inArray, lte } from "drizzle-orm"
import type { DrizzleD1Database } from "drizzle-orm/d1"

import * as schema from "./db/schema"
import { dayStatus } from "./attendance"

export type Db = DrizzleD1Database<typeof schema>

const DEFAULT_SHIFT = { workDays: "[0,1,2,3,4]" }

export async function closeDay(db: Db, date: string): Promise<Record<string, number>> {
  const [employees, shifts, holiday, leaves, records] = await Promise.all([
    db.select().from(schema.employees).where(eq(schema.employees.status, "active")),
    db.select().from(schema.shifts),
    db.query.holidays.findFirst({ where: eq(schema.holidays.date, date) }),
    db
      .select({ employeeId: schema.leaveRequests.employeeId })
      .from(schema.leaveRequests)
      .where(
        and(
          eq(schema.leaveRequests.status, "approved"),
          lte(schema.leaveRequests.startDate, date),
          gte(schema.leaveRequests.endDate, date),
        ),
      ),
    db
      .select({ employeeId: schema.attendanceRecords.employeeId })
      .from(schema.attendanceRecords)
      .where(eq(schema.attendanceRecords.date, date)),
  ])

  const shiftById = new Map(shifts.map((s) => [s.id, s]))
  const fallback = shifts.find((s) => s.isDefault === 1) ?? DEFAULT_SHIFT
  const onLeave = new Set(leaves.map((l) => l.employeeId))
  const recorded = new Set(records.map((r) => r.employeeId))

  const counts: Record<string, number> = {}
  const rows: (typeof schema.attendanceRecords.$inferInsert)[] = []
  for (const e of employees) {
    if (recorded.has(e.id)) continue
    if (e.hireDate && e.hireDate > date) continue
    const shift = (e.shiftId && shiftById.get(e.shiftId)) || fallback
    const status = dayStatus(date, shift, { holiday: Boolean(holiday), onLeave: onLeave.has(e.id), hasRecord: false })
    counts[status] = (counts[status] ?? 0) + 1
    rows.push({ id: `att_${crypto.randomUUID().replace(/-/g, "")}`, employeeId: e.id, date, status, source: "system" })
  }
  // D1 يحدّ عدد المعاملات في الاستعلام الواحد، فتُكتب دفعات صغيرة
  for (let i = 0; i < rows.length; i += 10) {
    await db.insert(schema.attendanceRecords).values(rows.slice(i, i + 10)).onConflictDoNothing()
  }
  return counts
}

/** يُستعمل في التقارير: من كان في إجازة معتمدة في يوم. */
export async function onLeaveIds(db: Db, date: string, employeeIds: string[]): Promise<Set<string>> {
  if (!employeeIds.length) return new Set()
  const rows = await db
    .select({ employeeId: schema.leaveRequests.employeeId })
    .from(schema.leaveRequests)
    .where(
      and(
        eq(schema.leaveRequests.status, "approved"),
        lte(schema.leaveRequests.startDate, date),
        gte(schema.leaveRequests.endDate, date),
        inArray(schema.leaveRequests.employeeId, employeeIds),
      ),
    )
  return new Set(rows.map((r) => r.employeeId))
}
