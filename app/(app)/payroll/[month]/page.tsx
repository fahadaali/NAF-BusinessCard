import Link from "next/link"
import { notFound } from "next/navigation"
import { asc, eq } from "drizzle-orm"
import { FileOutput, RefreshCw, Send, TriangleAlert } from "lucide-react"

import { Page } from "@/components/ui/app-shell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/common/controls"
import { ActionForm, FormField, SubmitBar } from "@/components/common/action-form"
import { Forbidden } from "@/components/common/forbidden"
import { PageHeader } from "@/components/common/page-header"
import { RunStatusBadge } from "@/components/payroll/run-status"
import { Money } from "@/components/money"
import { editItem, moveRun, regenerateRun } from "@/lib/actions/payroll"
import { userWith } from "@/lib/auth/session"
import { getDb, schema } from "@/lib/db"
import { formatAmount, formatMonth, formatNumber, isolate } from "@/lib/format"
import { parseDetails } from "@/lib/payroll-server"
import { T } from "@/lib/terms"

const P = T.payroll

type Item = typeof schema.payrollItems.$inferSelect
const gross = (i: Item) =>
  i.basic + i.housing + i.transport + i.otherAllowances + i.additions + i.eosAward + i.leaveEncashment
const cuts = (i: Item) => i.deductions + i.absenceDeduction + i.lateDeduction + i.unpaidLeaveDeduction
const riyal = (h: number) => h / 100

export default async function PayrollRunPage({ params }: { params: Promise<{ month: string }> }) {
  const { user, allowed } = await userWith("payroll.manage")
  if (!allowed) return <Page><Forbidden /></Page>

  const { month } = await params
  const db = getDb()
  const run = await db.query.payrollRuns.findFirst({ where: eq(schema.payrollRuns.month, month) })
  if (!run) notFound()
  const rows = await db
    .select({ item: schema.payrollItems, name: schema.employees.nameAr, no: schema.employees.employeeNo })
    .from(schema.payrollItems)
    .innerJoin(schema.employees, eq(schema.employees.id, schema.payrollItems.employeeId))
    .where(eq(schema.payrollItems.runId, run.id))
    .orderBy(asc(schema.employees.nameAr))

  const sum = (f: (i: Item) => number) => rows.reduce((a, r) => a + f(r.item), 0)
  const draft = run.status === "draft"
  const canApprove = run.status === "review" && run.submittedBy !== user.employee.id

  return (
    <Page width="wide">
      <PageHeader
        title={`${P.title} · ${isolate(formatMonth(`${month}-01`))}`}
        description={<RunStatusBadge status={run.status} />}
        actions={
          run.status === "approved" || run.status === "closed" ? (
            <Button asChild variant="outline">
              <a href={`/api/payroll/${month}/bank`}>
                <FileOutput aria-hidden="true" />
                {P.bankFile}
              </a>
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-6">
        <Card>
          <CardContent className="flex flex-col gap-6 pt-6">
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-6">
              <Stat label={P.employees}>
                <bdi className="tabular-nums">{formatNumber(rows.length)}</bdi>
              </Stat>
              <Stat label={P.gross}>
                <Money value={riyal(sum(gross))} />
              </Stat>
              <Stat label={P.totalDeductions}>
                <Money value={riyal(sum(cuts))} />
              </Stat>
              <Stat label={P.gosiEmployee}>
                <Money value={riyal(sum((i) => i.gosiEmployee))} />
              </Stat>
              <Stat label={P.gosiEmployer}>
                <Money value={riyal(sum((i) => i.gosiEmployer))} />
              </Stat>
              <Stat label={P.totalNet} strong>
                <Money value={riyal(run.totalNet)} />
              </Stat>
            </dl>

            <div className="flex flex-wrap items-start gap-4">
              {draft ? (
                <>
                  <ActionForm action={moveRun.bind(null, run.id, "review")}>
                    <SubmitBar label={P.submit} pendingLabel={T.loading.sending} icon={<Send aria-hidden="true" />} />
                  </ActionForm>
                  <ActionForm action={regenerateRun.bind(null, run.id)}>
                    <SubmitBar label={P.regenerate} pendingLabel={T.loading.generating} variant="outline" icon={<RefreshCw aria-hidden="true" />} />
                  </ActionForm>
                </>
              ) : null}
              {run.status === "review" ? (
                <>
                  {canApprove ? (
                    <ActionForm action={moveRun.bind(null, run.id, "approved")}>
                      <SubmitBar label={P.approve} pendingLabel={T.loading.approving} />
                    </ActionForm>
                  ) : (
                    <p className="text-sm text-muted-foreground">{P.selfApprove}</p>
                  )}
                  <ActionForm action={moveRun.bind(null, run.id, "draft")}>
                    <SubmitBar label={P.returnDraft} pendingLabel={T.loading.saving} variant="outline" />
                  </ActionForm>
                </>
              ) : null}
              {run.status === "approved" ? (
                <ActionForm action={moveRun.bind(null, run.id, "closed")}>
                  <p className="text-sm text-muted-foreground">{P.closeHint}</p>
                  <SubmitBar label={P.close} pendingLabel={T.loading.saving} />
                </ActionForm>
              ) : null}
            </div>
            {run.status !== "approved" && run.status !== "closed" ? (
              <p className="text-sm text-muted-foreground">{P.bankHint}</p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{P.adjustments.employee}</TableHead>
                  <TableHead>{P.paidDays}</TableHead>
                  <TableHead>{P.gross}</TableHead>
                  <TableHead>{P.totalDeductions}</TableHead>
                  <TableHead>{P.gosiEmployee}</TableHead>
                  <TableHead>{P.net}</TableHead>
                  <TableHead>{P.details}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(({ item: i, name }) => {
                  const d = parseDetails(i.details)
                  return (
                    <TableRow key={i.id}>
                      <TableCell className="font-medium">
                        <a
                          href={`/payslips/${month}?employee=${i.employeeId}`}
                          target="_blank"
                          rel="noopener"
                          className="text-primary-strong hover:underline"
                        >
                          {name}
                        </a>
                      </TableCell>
                      <TableCell>
                        <bdi className="tabular-nums">{formatNumber(i.paidDays)}</bdi>
                      </TableCell>
                      <TableCell>
                        <Money value={riyal(gross(i))} />
                      </TableCell>
                      <TableCell>
                        <Money value={riyal(cuts(i))} />
                      </TableCell>
                      <TableCell>
                        <Money value={riyal(i.gosiEmployee)} />
                      </TableCell>
                      <TableCell className="font-semibold">
                        <Money value={riyal(i.net)} />
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {d.warnings.map((w) => (
                            <Badge key={w} variant={w === "negative" ? "destructive" : "warning"}>
                              <TriangleAlert aria-hidden="true" />
                              {P.warnings[w]}
                            </Badge>
                          ))}
                          {i.edited ? <Badge variant="info">{P.edited}</Badge> : null}
                          {d.settlement ? <Badge variant="info">{T.employee.settlement.title}</Badge> : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {draft ? (
          <Card>
            <CardHeader>
              <CardTitle>{P.suggested}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">{P.editHint}</p>
              <p className="text-sm text-muted-foreground">{P.lateHint}</p>
              {rows.map(({ item: i, name }) => {
                const d = parseDetails(i.details)
                const facts = [
                  d.absentDays ? P.absentDays(isolate(formatNumber(d.absentDays))) : null,
                  d.unpaidDays ? P.unpaidDays(isolate(formatAmount(d.unpaidDays))) : null,
                  d.lateMinutes ? P.lateMinutes(isolate(formatNumber(d.lateMinutes))) : null,
                ].filter(Boolean)
                return (
                  <details key={i.id} className="rounded-md border border-border p-4">
                    <summary className="cursor-pointer font-medium">
                      {name}
                      {facts.length ? <span className="ms-2 text-sm font-normal text-muted-foreground">{facts.join(" · ")}</span> : null}
                    </summary>
                    <ActionForm action={editItem.bind(null, i.id)} keepValues className="mt-4">
                      <div className="grid gap-4 sm:grid-cols-3">
                        <FormField name="absence" label={P.absence} htmlFor={`${i.id}-absence`}>
                          <Input id={`${i.id}-absence`} name="absence" type="number" min={0} step="0.01" dir="ltr" defaultValue={riyal(i.absenceDeduction)} />
                        </FormField>
                        <FormField name="late" label={P.late} htmlFor={`${i.id}-late`}>
                          <Input id={`${i.id}-late`} name="late" type="number" min={0} step="0.01" dir="ltr" defaultValue={riyal(i.lateDeduction)} />
                        </FormField>
                        <FormField name="unpaid" label={P.unpaidLeave} htmlFor={`${i.id}-unpaid`}>
                          <Input id={`${i.id}-unpaid`} name="unpaid" type="number" min={0} step="0.01" dir="ltr" defaultValue={riyal(i.unpaidLeaveDeduction)} />
                        </FormField>
                      </div>
                      <SubmitBar label={T.actions.save} pendingLabel={T.loading.saving} />
                    </ActionForm>
                  </details>
                )
              })}
              <p className="text-sm">
                <Link href="/payroll/adjustments" className="text-primary-strong hover:underline">
                  {P.adjustments.title}
                </Link>
              </p>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </Page>
  )
}

function Stat({ label, children, strong = false }: { label: string; children: React.ReactNode; strong?: boolean }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={strong ? "text-xl font-bold" : "text-lg font-semibold"}>{children}</dd>
    </div>
  )
}
