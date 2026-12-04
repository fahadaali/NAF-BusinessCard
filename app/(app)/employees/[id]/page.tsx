import { notFound } from "next/navigation"
import { desc, eq } from "drizzle-orm"
import { Download } from "lucide-react"

import { Page } from "@/components/ui/app-shell"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EmptyState } from "@/components/common/empty-state"
import { Forbidden } from "@/components/common/forbidden"
import { PageHeader } from "@/components/common/page-header"
import { StatusBadge } from "@/components/common/status-badge"
import { saveSalary, updateEmployee, uploadDocument } from "@/lib/actions/employees"
import { can } from "@/lib/auth/roles"
import { requireUser } from "@/lib/auth/session"
import { getDb, schema } from "@/lib/db"
import { canViewEmployee, employeeFormOptions } from "@/lib/employees"
import { formatAmount, formatDate, formatPhone } from "@/lib/format"
import { Money } from "@/components/money"
import { settlementFor, type Settlement } from "@/lib/settlement-server"
import { todayRiyadh } from "@/lib/time"
import { T } from "@/lib/terms"
import { EmployeeForm } from "../employee-form"
import { DocumentUpload } from "./document-upload"
import { SalaryForm } from "./salary-form"

const F = T.employee.f
const ST = T.employee.settlement

function shareLabel(share: number): string {
  if (share === 0) return ST.shares.none
  if (share === 1) return ST.shares.full
  return share < 0.5 ? ST.shares.third : ST.shares.twoThirds
}

/** التسوية النهائية كما ستُصرف في مسير شهر آخر يوم عمل. */
function SettlementCard({ s }: { s: Settlement | null }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{ST.title}</CardTitle>
        <p className="text-sm text-muted-foreground">{ST.hint}</p>
      </CardHeader>
      <CardContent>
        {s ? (
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Detail label={F.terminationDate}><bdi>{formatDate(s.lastDay)}</bdi></Detail>
            <Detail label={F.terminationReason}>{T.employee.termination[s.reason]}</Detail>
            <Detail label={ST.wage}><Money value={s.wage / 100} /></Detail>
            <Detail label={ST.years}><bdi className="tabular-nums">{formatAmount(s.years)}</bdi></Detail>
            <Detail label={ST.fullAward}><Money value={s.fullAward / 100} /></Detail>
            <Detail label={ST.share}>{shareLabel(s.share)}</Detail>
            <Detail label={ST.award}><Money value={s.award / 100} /></Detail>
            <Detail label={ST.leaveDays}><bdi className="tabular-nums">{formatAmount(s.leaveDays)}</bdi></Detail>
            <Detail label={ST.leavePay}><Money value={s.leavePay / 100} /></Detail>
            <Detail label={ST.total}><Money value={(s.award + s.leavePay) / 100} /></Detail>
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">{ST.missing}</p>
        )}
      </CardContent>
    </Card>
  )
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children || "—"}</dd>
    </div>
  )
}

export default async function EmployeePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const db = getDb()
  const employee = await db.query.employees.findFirst({ where: eq(schema.employees.id, id) })
  if (!employee) notFound()
  if (!canViewEmployee(user, employee)) return <Page><Forbidden /></Page>

  const manage = can(user.role, "employees.manage")
  const payroll = can(user.role, "payroll.manage")
  const isSelf = employee.id === user.employee.id

  const [department, manager, documents, salary] = await Promise.all([
    employee.departmentId
      ? db.query.departments.findFirst({ where: eq(schema.departments.id, employee.departmentId) })
      : null,
    employee.managerId ? db.query.employees.findFirst({ where: eq(schema.employees.id, employee.managerId) }) : null,
    manage || isSelf
      ? db
          .select()
          .from(schema.employeeDocuments)
          .where(eq(schema.employeeDocuments.employeeId, id))
          .orderBy(desc(schema.employeeDocuments.createdAt))
      : [],
    payroll
      ? db.select().from(schema.salaryComponents).where(eq(schema.salaryComponents.employeeId, id))
      : [],
  ])

  const settlement = payroll && employee.status === "terminated" ? await settlementFor(employee) : undefined

  const salaryValues = { basic: 0, housing: 0, transport: 0, other: 0, effectiveFrom: todayRiyadh() }
  for (const c of salary) {
    salaryValues[c.kind as "basic" | "housing" | "transport" | "other"] = c.amount / 100
    salaryValues.effectiveFrom = c.effectiveFrom
  }

  return (
    <Page width="wide">
      <PageHeader
        title={employee.nameAr}
        description={[employee.titleAr, department?.nameAr].filter(Boolean).join(" · ")}
        actions={<StatusBadge status={employee.status} />}
      />

      <div className="flex flex-col gap-6">
        <Card>
          <CardContent className="pt-6">
            {manage ? (
              <EmployeeForm
                action={updateEmployee.bind(null, id)}
                values={employee}
                submitLabel={T.actions.save}
                {...await employeeFormOptions(id, employee.managerId)}
              />
            ) : (
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Detail label={F.employeeNo}><bdi>{employee.employeeNo}</bdi></Detail>
                <Detail label={F.email}><bdi>{employee.email}</bdi></Detail>
                <Detail label={F.mobile}>{employee.mobile ? <bdi>{formatPhone(employee.mobile)}</bdi> : null}</Detail>
                <Detail label={F.titleAr}>{employee.titleAr}</Detail>
                <Detail label={F.department}>{department?.nameAr}</Detail>
                <Detail label={F.manager}>{manager?.nameAr}</Detail>
                <Detail label={F.hireDate}>{employee.hireDate ? <bdi>{formatDate(employee.hireDate)}</bdi> : null}</Detail>
                {isSelf ? (
                  <>
                    <Detail label={F.idNumber}><bdi>{employee.idNumber}</bdi></Detail>
                    <Detail label={F.idExpiry}>{employee.idExpiry ? <bdi>{formatDate(employee.idExpiry)}</bdi> : null}</Detail>
                    <Detail label={F.iban}><bdi>{employee.iban}</bdi></Detail>
                  </>
                ) : null}
              </dl>
            )}
          </CardContent>
        </Card>

        {payroll ? (
          <Card>
            <CardHeader>
              <CardTitle>{T.employee.sections.salary}</CardTitle>
            </CardHeader>
            <CardContent>
              <SalaryForm action={saveSalary.bind(null, id)} values={salaryValues} />
            </CardContent>
          </Card>
        ) : null}

        {settlement !== undefined ? <SettlementCard s={settlement} /> : null}

        {manage || isSelf ? (
          <Card>
            <CardHeader>
              <CardTitle>{T.employee.sections.documents}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              {documents.length === 0 ? (
                <EmptyState text={T.employee.docs.empty} />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{T.fields.title}</TableHead>
                      <TableHead>{T.employee.docs.kind}</TableHead>
                      <TableHead>{T.employee.docs.expiresOn}</TableHead>
                      <TableHead>
                        <span className="sr-only">{T.actions.download}</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {documents.map((doc) => (
                      <TableRow key={doc.id}>
                        <TableCell>{doc.title}</TableCell>
                        <TableCell>{T.employee.docs[doc.kind as keyof typeof T.employee.docs] as string}</TableCell>
                        <TableCell>{doc.expiresOn ? <bdi>{formatDate(doc.expiresOn)}</bdi> : null}</TableCell>
                        <TableCell>
                          <a
                            href={`/api/files/documents/${doc.id}`}
                            className="inline-flex items-center gap-1 text-primary-strong hover:underline"
                          >
                            <Download size={16} aria-hidden="true" />
                            {T.actions.download}
                          </a>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              {manage ? <DocumentUpload action={uploadDocument.bind(null, id)} /> : null}
            </CardContent>
          </Card>
        ) : null}
      </div>
    </Page>
  )
}
