import "server-only"
import { and, asc, eq, gte, inArray, lte } from "drizzle-orm"

import { getDb, schema } from "@/lib/db"
import { annualEntitlement, balance, sickUsage, type Balance } from "@/lib/leave"

export type LeaveType = typeof schema.leaveTypes.$inferSelect
export type LeaveRequest = typeof schema.leaveRequests.$inferSelect
type Employee = Pick<typeof schema.employees.$inferSelect, "id" | "hireDate">

export const LIVE_STATUSES = ["pending", "approved"] as const

export async function leaveTypes(activeOnly = true): Promise<LeaveType[]> {
  const db = getDb()
  const q = db.select().from(schema.leaveTypes)
  return (activeOnly ? q.where(eq(schema.leaveTypes.active, 1)) : q).orderBy(asc(schema.leaveTypes.sortOrder))
}

export async function holidaySet(from?: string, to?: string): Promise<Set<string>> {
  const db = getDb()
  const where = from && to ? and(gte(schema.holidays.date, from), lte(schema.holidays.date, to)) : undefined
  const rows = await db.select({ date: schema.holidays.date }).from(schema.holidays).where(where)
  return new Set(rows.map((r) => r.date))
}

/** إجازات الموظف القائمة (معتمدة أو قيد المراجعة). */
export async function liveLeaves(employeeId: string): Promise<LeaveRequest[]> {
  return getDb()
    .select()
    .from(schema.leaveRequests)
    .where(and(eq(schema.leaveRequests.employeeId, employeeId), inArray(schema.leaveRequests.status, [...LIVE_STATUSES])))
}

/** رصيد نوعٍ سنويّ لموظف في سنة ميلادية. الطلب يُنسب إلى سنة بدايته. */
export async function annualBalance(employee: Employee, type: LeaveType, year: number, live?: LeaveRequest[]): Promise<Balance> {
  const db = getDb()
  const [row, leaves] = await Promise.all([
    db.query.leaveBalances.findFirst({
      where: and(
        eq(schema.leaveBalances.employeeId, employee.id),
        eq(schema.leaveBalances.leaveTypeId, type.id),
        eq(schema.leaveBalances.year, year),
      ),
    }),
    live ?? liveLeaves(employee.id),
  ])
  let used = 0
  let pending = 0
  for (const l of leaves) {
    if (l.leaveTypeId !== type.id || !l.startDate.startsWith(String(year))) continue
    if (l.status === "approved") used += l.days
    else pending += l.days
  }
  return balance({
    entitled: annualEntitlement(type, employee.hireDate, year),
    carried: row?.carried ?? 0,
    adjusted: row?.adjusted ?? 0,
    used,
    pending,
  })
}

/** المستعمل من المرضية في سنتها قبل تاريخٍ معيّن — م117. */
export function sickUsedBefore(live: LeaveRequest[], sickTypeIds: Set<string>, start: string, excludeId?: string) {
  const previous = live.filter((l) => sickTypeIds.has(l.leaveTypeId) && l.id !== excludeId)
  return sickUsage(previous, start)
}
