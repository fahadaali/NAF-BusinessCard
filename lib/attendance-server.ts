import "server-only"
import { and, eq } from "drizzle-orm"

import { getDb, schema } from "@/lib/db"
import { newId } from "@/lib/ids"
import { lateEarly, workDaysOf, type Office, type ShiftRule } from "@/lib/attendance"
import { riyadhMinutesOfDay, weekday } from "@/lib/time"

const FALLBACK_SHIFT: ShiftRule = { startTime: "08:00", endTime: "16:00", graceMinutes: 0, workDays: "[0,1,2,3,4]" }

/** دوام الموظف، أو الدوام الافتراضي. */
export async function shiftFor(employee: { shiftId: string | null }): Promise<ShiftRule> {
  const db = getDb()
  if (employee.shiftId) {
    const s = await db.query.shifts.findFirst({ where: eq(schema.shifts.id, employee.shiftId) })
    if (s) return s
  }
  return (await db.query.shifts.findFirst({ where: eq(schema.shifts.isDefault, 1) })) ?? FALLBACK_SHIFT
}

/** هل اليوم يوم عمل للموظف؟ في الراحة الأسبوعية والعطلة الرسمية لا يُحسب تأخير ولا خروج مبكر. */
export async function isWorkingDay(shift: Pick<ShiftRule, "workDays">, date: string): Promise<boolean> {
  if (!workDaysOf(shift).includes(weekday(date))) return false
  const holiday = await getDb().query.holidays.findFirst({ where: eq(schema.holidays.date, date) })
  return !holiday
}

export async function activeOffices(): Promise<Office[]> {
  return getDb().select().from(schema.officeLocations).where(eq(schema.officeLocations.active, 1))
}

/** يكتب تصحيحاً معتمداً في سجل اليوم ويعيد حساب التأخير والخروج المبكر. */
export async function applyCorrection(c: typeof schema.attendanceCorrections.$inferSelect) {
  const db = getDb()
  const employee = await db.query.employees.findFirst({ where: eq(schema.employees.id, c.employeeId) })
  if (!employee) return
  const shift = await shiftFor(employee)
  const existing = await db.query.attendanceRecords.findFirst({
    where: and(eq(schema.attendanceRecords.employeeId, c.employeeId), eq(schema.attendanceRecords.date, c.date)),
  })

  const checkIn = c.kind === "check_out" ? (existing?.checkIn ?? null) : c.checkIn
  const checkOut = c.kind === "check_in" ? (existing?.checkOut ?? null) : c.checkOut
  const working = await isWorkingDay(shift, c.date)
  const { lateMinutes, earlyMinutes } = working
    ? lateEarly(shift, checkIn !== null ? riyadhMinutesOfDay(checkIn) : null, checkOut !== null ? riyadhMinutesOfDay(checkOut) : null)
    : { lateMinutes: 0, earlyMinutes: 0 }
  // التصحيح المعتمد يُسقط وسم «خارج النطاق» عن الجهة التي صحّحها: اعتمده إنسان
  const values = {
    checkIn,
    checkOut,
    lateMinutes,
    earlyMinutes,
    status: "present",
    source: "correction",
    ...(c.kind !== "check_out" ? { inOutside: 0 } : {}),
    ...(c.kind !== "check_in" ? { outOutside: 0 } : {}),
  }
  if (existing) {
    await db.update(schema.attendanceRecords).set(values).where(eq(schema.attendanceRecords.id, existing.id))
  } else {
    await db.insert(schema.attendanceRecords).values({ id: newId("att_"), employeeId: c.employeeId, date: c.date, ...values })
  }
}
