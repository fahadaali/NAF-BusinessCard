import "server-only"
import { and, eq, gte, inArray, lte, or, sql } from "drizzle-orm"

import { getDb, schema } from "@/lib/db"
import { newId } from "@/lib/ids"
import { minutesOf } from "@/lib/attendance"
import { settlementFor } from "@/lib/settlement-server"
import {
  DEFAULT_GOSI,
  GOSI_CLASSES,
  computeItem,
  daysWithin,
  monthRange,
  netOf,
  sickUnpaidDays,
  type GosiClass,
  type GosiRates,
  type Salary,
} from "@/lib/payroll"

const GOSI_KEY = "payroll.gosi"

/** مسير الشهر معتمد أو مقفل: لا يُغيَّر حضوره بعدُ حتى لا يخالف القسائم. */
export async function payrollFrozen(month: string): Promise<boolean> {
  const run = await getDb().query.payrollRuns.findFirst({ where: eq(schema.payrollRuns.month, month) })
  return run?.status === "approved" || run?.status === "closed"
}

export async function gosiRates(): Promise<GosiRates> {
  const row = await getDb().query.settings.findFirst({ where: eq(schema.settings.key, GOSI_KEY) })
  if (!row) return DEFAULT_GOSI
  try {
    return { ...DEFAULT_GOSI, ...(JSON.parse(row.value) as GosiRates) }
  } catch {
    return DEFAULT_GOSI
  }
}

export async function saveGosiRates(rates: GosiRates) {
  await getDb()
    .insert(schema.settings)
    .values({ key: GOSI_KEY, value: JSON.stringify(rates) })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value: JSON.stringify(rates) } })
}

export const asGosiClass = (v: string | null): GosiClass | null =>
  v && (GOSI_CLASSES as string[]).includes(v) ? (v as GosiClass) : null

export interface ItemDetails {
  absentDays: number
  unpaidDays: number
  lateMinutes: number
  warnings: ("noGosiClass" | "noIban" | "negative")[]
  adjustments: { kind: string; label: string; amount: number }[]
  /** في شهر انتهاء الخدمة: أساس المكافأة وبدل الإجازة */
  settlement?: { lastDay: string; reason: string; years: number; share: number; leaveDays: number }
}

/**
 * يحتسب بنود المسير من عناصر الراتب والحضور والإجازات والبنود اليدوية.
 * البنود التي عدّلتها الموارد البشرية تُبقي خصوماتها الثلاثة.
 */
export async function computeRun(runId: string, month: string) {
  const db = getDb()
  const { start, end } = monthRange(month)
  const [employees, components, shifts, attendance, leaves, sickTypes, unpaidTypes, adjustments, existing, rates] =
    await Promise.all([
      // النشطون، ومن انتهت خدمته في هذا الشهر أو بعده فيُصرف له ما خدمه وتسويته
      db
        .select()
        .from(schema.employees)
        .where(
          or(
            eq(schema.employees.status, "active"),
            and(eq(schema.employees.status, "terminated"), gte(schema.employees.terminationDate, start)),
          ),
        ),
      db.select().from(schema.salaryComponents),
      db.select().from(schema.shifts),
      db
        .select()
        .from(schema.attendanceRecords)
        .where(and(gte(schema.attendanceRecords.date, start), lte(schema.attendanceRecords.date, end))),
      db
        .select()
        .from(schema.leaveRequests)
        .where(and(eq(schema.leaveRequests.status, "approved"), lte(schema.leaveRequests.startDate, end), gte(schema.leaveRequests.endDate, start))),
      db.select({ id: schema.leaveTypes.id }).from(schema.leaveTypes).where(eq(schema.leaveTypes.kind, "sick")),
      db.select({ id: schema.leaveTypes.id }).from(schema.leaveTypes).where(eq(schema.leaveTypes.paid, 0)),
      db.select().from(schema.payrollAdjustments).where(eq(schema.payrollAdjustments.month, month)),
      db.select().from(schema.payrollItems).where(eq(schema.payrollItems.runId, runId)),
      gosiRates(),
    ])

  const sickIds = new Set(sickTypes.map((t) => t.id))
  const unpaidIds = new Set(unpaidTypes.map((t) => t.id))
  const shiftById = new Map(shifts.map((s) => [s.id, s]))
  const defaultShift = shifts.find((s) => s.isDefault === 1)
  const prior = new Map(existing.map((i) => [i.employeeId, i]))

  const rows: (typeof schema.payrollItems.$inferInsert)[] = []
  for (const e of employees) {
    if (e.hireDate && e.hireDate > end) continue
    if (e.terminationDate && e.terminationDate < start) continue
    const salary: Salary = { basic: 0, housing: 0, transport: 0, other: 0 }
    for (const c of components) if (c.employeeId === e.id) salary[c.kind as keyof Salary] += c.amount
    if (salary.basic + salary.housing + salary.transport + salary.other === 0) continue

    const mine = attendance.filter((a) => a.employeeId === e.id)
    const absentDays = mine.filter((a) => a.status === "absent").length
    const lateMinutes = mine.reduce((a, r) => a + r.lateMinutes, 0)
    let unpaidDays = 0
    for (const l of leaves) {
      if (l.employeeId !== e.id) continue
      if (unpaidIds.has(l.leaveTypeId)) unpaidDays += daysWithin(l.startDate, l.endDate, month)
      else if (sickIds.has(l.leaveTypeId) && l.payTiers) unpaidDays += sickUnpaidDays({ ...l, payTiers: JSON.parse(l.payTiers) }, month)
    }
    const adj = adjustments.filter((a) => a.employeeId === e.id)
    const additions = adj.filter((a) => a.kind === "addition").reduce((a, r) => a + r.amount, 0)
    const deductions = adj.filter((a) => a.kind === "deduction").reduce((a, r) => a + r.amount, 0)
    const shift = (e.shiftId && shiftById.get(e.shiftId)) || defaultShift
    const shiftMinutes = shift ? minutesOf(shift.endTime) - minutesOf(shift.startTime) : 480
    const gosiClass = asGosiClass(e.gosiClass)
    // التسوية النهائية تُصرف في شهر آخر يوم عمل — م88: خلال أسبوع من انتهاء العلاقة
    const settlement = e.terminationDate && e.terminationDate <= end ? await settlementFor(e, salary) : null

    const r = computeItem(
      {
        salary,
        hireDate: e.hireDate,
        lastDay: e.terminationDate,
        gosiClass,
        absentDays,
        unpaidLeaveDays: unpaidDays,
        lateMinutes,
        shiftMinutes,
        additions,
        deductions,
        eosAward: settlement?.award ?? 0,
        leaveEncashment: settlement?.leavePay ?? 0,
      },
      month,
      rates,
    )
    const before = prior.get(e.id)
    if (before?.edited) {
      r.absenceDeduction = before.absenceDeduction
      r.lateDeduction = before.lateDeduction
      r.unpaidLeaveDeduction = before.unpaidLeaveDeduction
      r.net = netOf({ ...r, additions, deductions })
    }
    const warnings: ItemDetails["warnings"] = []
    if (!gosiClass) warnings.push("noGosiClass")
    if (!e.iban) warnings.push("noIban")
    if (r.net < 0) warnings.push("negative")
    const details: ItemDetails = {
      absentDays,
      unpaidDays,
      lateMinutes,
      warnings,
      adjustments: adj.map((a) => ({ kind: a.kind, label: a.label, amount: a.amount })),
      ...(settlement
        ? {
            settlement: {
              lastDay: settlement.lastDay,
              reason: settlement.reason,
              years: settlement.years,
              share: settlement.share,
              leaveDays: settlement.leaveDays,
            },
          }
        : {}),
    }
    rows.push({
      id: before?.id ?? newId("pi_"),
      runId,
      employeeId: e.id,
      basic: r.basic,
      housing: r.housing,
      transport: r.transport,
      otherAllowances: r.otherAllowances,
      additions,
      deductions,
      absenceDeduction: r.absenceDeduction,
      lateDeduction: r.lateDeduction,
      unpaidLeaveDeduction: r.unpaidLeaveDeduction,
      gosiEmployee: r.gosiEmployee,
      gosiEmployer: r.gosiEmployer,
      gosiBase: r.gosiBase,
      paidDays: r.paidDays,
      eosAward: r.eosAward,
      leaveEncashment: r.leaveEncashment,
      edited: before?.edited ?? 0,
      net: r.net,
      details: JSON.stringify(details),
    })
  }

  // من خرج من المسير (انتهت خدمته أو أُزيل راتبه) تُحذف بنوده
  const keep = new Set(rows.map((r) => r.employeeId))
  const gone = existing.filter((i) => !keep.has(i.employeeId)).map((i) => i.id)
  if (gone.length) await db.delete(schema.payrollItems).where(inArray(schema.payrollItems.id, gone))
  for (let i = 0; i < rows.length; i += 5) {
    await db
      .insert(schema.payrollItems)
      .values(rows.slice(i, i + 5))
      .onConflictDoUpdate({
        target: [schema.payrollItems.runId, schema.payrollItems.employeeId],
        set: {
          basic: sqlExcluded("basic"),
          housing: sqlExcluded("housing"),
          transport: sqlExcluded("transport"),
          otherAllowances: sqlExcluded("other_allowances"),
          additions: sqlExcluded("additions"),
          deductions: sqlExcluded("deductions"),
          absenceDeduction: sqlExcluded("absence_deduction"),
          lateDeduction: sqlExcluded("late_deduction"),
          unpaidLeaveDeduction: sqlExcluded("unpaid_leave_deduction"),
          gosiEmployee: sqlExcluded("gosi_employee"),
          gosiEmployer: sqlExcluded("gosi_employer"),
          gosiBase: sqlExcluded("gosi_base"),
          paidDays: sqlExcluded("paid_days"),
          eosAward: sqlExcluded("eos_award"),
          leaveEncashment: sqlExcluded("leave_encashment"),
          net: sqlExcluded("net"),
          details: sqlExcluded("details"),
        },
      })
  }
  const totalNet = rows.reduce((a, r) => a + (r.net ?? 0), 0)
  await db.update(schema.payrollRuns).set({ totalNet }).where(eq(schema.payrollRuns.id, runId))
  return rows.length
}


const sqlExcluded = (col: string) => sql.raw(`excluded.${col}`)

export async function refreshTotal(runId: string) {
  const db = getDb()
  const items = await db.select({ net: schema.payrollItems.net }).from(schema.payrollItems).where(eq(schema.payrollItems.runId, runId))
  await db
    .update(schema.payrollRuns)
    .set({ totalNet: items.reduce((a, i) => a + i.net, 0) })
    .where(eq(schema.payrollRuns.id, runId))
}

export function parseDetails(v: string | null): ItemDetails {
  try {
    return { absentDays: 0, unpaidDays: 0, lateMinutes: 0, warnings: [], adjustments: [], ...(v ? JSON.parse(v) : {}) }
  } catch {
    return { absentDays: 0, unpaidDays: 0, lateMinutes: 0, warnings: [], adjustments: [] }
  }
}
