import { and, eq } from "drizzle-orm"

import { can } from "@/lib/auth/roles"
import { getCurrentUser } from "@/lib/auth/session"
import { getDb, schema } from "@/lib/db"
import { formatMonth } from "@/lib/format"
import { payslipDocument } from "@/lib/payslip"
import { T } from "@/lib/terms"

const P = T.payroll
const S = T.employee.salary

/**
 * قسيمة الراتب للطباعة. يراها الموظف لنفسه بعد إقفال المسير، وتراها
 * الموارد البشرية لأي موظف في أي حال بـ ?employee=.
 */
export async function GET(request: Request, { params }: { params: Promise<{ month: string }> }) {
  const { month } = await params
  const user = await getCurrentUser()
  if (!user) return new Response(null, { status: 401 })
  if (!/^\d{4}-\d{2}$/.test(month)) return new Response(null, { status: 404 })

  const manage = can(user.role, "payroll.manage")
  const asked = new URL(request.url).searchParams.get("employee")
  const employeeId = manage && asked ? asked : user.employee.id

  const db = getDb()
  const run = await db.query.payrollRuns.findFirst({ where: eq(schema.payrollRuns.month, month) })
  if (!run) return new Response(null, { status: 404 })
  if (!manage && run.status !== "closed") return new Response(null, { status: 404 })

  const row = await db
    .select({ item: schema.payrollItems, employee: schema.employees })
    .from(schema.payrollItems)
    .innerJoin(schema.employees, eq(schema.employees.id, schema.payrollItems.employeeId))
    .where(and(eq(schema.payrollItems.runId, run.id), eq(schema.payrollItems.employeeId, employeeId)))
    .get()
  if (!row) return new Response(null, { status: 404 })
  const { item: i, employee: e } = row

  const html = payslipDocument({
    month: formatMonth(`${month}-01`),
    employeeName: e.nameAr,
    employeeNo: e.employeeNo,
    title: e.titleAr,
    paidDays: i.paidDays,
    earnings: [
      [S.basic, i.basic],
      [S.housing, i.housing],
      [S.transport, i.transport],
      [S.other, i.otherAllowances],
      [P.additions, i.additions],
      [P.eosAward, i.eosAward],
      [P.leaveEncashment, i.leaveEncashment],
    ],
    deductions: [
      [P.absence, i.absenceDeduction],
      [P.late, i.lateDeduction],
      [P.unpaidLeave, i.unpaidLeaveDeduction],
      [P.deductions, i.deductions],
      [P.gosiEmployee, i.gosiEmployee],
    ],
    net: i.net,
    logoUrl: `${new URL(request.url).origin}/brand/naf-logo.svg`,
  })
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store" } })
}
