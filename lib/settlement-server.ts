import "server-only"
import { and, eq } from "drizzle-orm"

import { getDb, schema } from "@/lib/db"
import { annualEntitlement, balance } from "@/lib/leave"
import { liveLeaves } from "@/lib/leave-data"
import { grossOf, type Salary } from "@/lib/payroll"
import { asTerminationReason, endOfServiceAward, leaveEncashment, type TerminationReason } from "@/lib/settlement"

type Employee = Pick<typeof schema.employees.$inferSelect, "id" | "hireDate" | "terminationDate" | "terminationReason">

export interface Settlement {
  lastDay: string
  reason: TerminationReason
  /** الأجر الفعلي الأخير شهرياً (م2: الأجر = الأجر الفعلي) */
  wage: number
  years: number
  fullAward: number
  share: number
  award: number
  leaveDays: number
  leavePay: number
}

/** عناصر الراتب الشهرية للموظف بالهللة. */
export async function salaryOf(employeeId: string): Promise<Salary> {
  const rows = await getDb().select().from(schema.salaryComponents).where(eq(schema.salaryComponents.employeeId, employeeId))
  const salary: Salary = { basic: 0, housing: 0, transport: 0, other: 0 }
  for (const c of rows) salary[c.kind as keyof Salary] += c.amount
  return salary
}

/**
 * التسوية النهائية لمن سُجّل له تاريخ انتهاء خدمة وسببه، وإلا null.
 * رصيد الإجازة السنوية يُحسب حتى آخر يوم عمل: المستحق بالتناسب والمرحّل والتعديل
 * ناقص المعتمد. المعلّق لا يُخصم — لم يُستعمل.
 */
export async function settlementFor(employee: Employee, salary?: Salary): Promise<Settlement | null> {
  const reason = asTerminationReason(employee.terminationReason)
  const lastDay = employee.terminationDate
  if (!reason || !lastDay || !employee.hireDate) return null

  const db = getDb()
  const year = Number(lastDay.slice(0, 4))
  const [pay, annual, live] = await Promise.all([
    salary ? Promise.resolve(salary) : salaryOf(employee.id),
    db.query.leaveTypes.findFirst({ where: eq(schema.leaveTypes.kind, "annual") }),
    liveLeaves(employee.id),
  ])
  const wage = grossOf(pay)
  const eos = endOfServiceAward({ hireDate: employee.hireDate, lastDay, reason, monthlyWage: wage })

  let leaveDays = 0
  if (annual) {
    const row = await db.query.leaveBalances.findFirst({
      where: and(
        eq(schema.leaveBalances.employeeId, employee.id),
        eq(schema.leaveBalances.leaveTypeId, annual.id),
        eq(schema.leaveBalances.year, year),
      ),
    })
    const used = live
      .filter((l) => l.leaveTypeId === annual.id && l.status === "approved" && l.startDate.startsWith(String(year)))
      .reduce((a, l) => a + l.days, 0)
    const b = balance({
      entitled: annualEntitlement(annual, employee.hireDate, year, lastDay),
      carried: row?.carried ?? 0,
      adjusted: row?.adjusted ?? 0,
      used,
      pending: 0,
    })
    leaveDays = Math.max(0, b.available)
  }

  return {
    lastDay,
    reason,
    wage,
    years: eos.years,
    fullAward: eos.full,
    share: eos.share,
    award: eos.amount,
    leaveDays,
    leavePay: leaveEncashment(leaveDays, wage),
  }
}
