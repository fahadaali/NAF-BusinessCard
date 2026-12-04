import { asc, eq } from "drizzle-orm"

import { Page } from "@/components/ui/app-shell"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/common/controls"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ActionForm, SubmitBar } from "@/components/common/action-form"
import { Days } from "@/components/common/days"
import { EmptyState } from "@/components/common/empty-state"
import { Forbidden } from "@/components/common/forbidden"
import { PageHeader } from "@/components/common/page-header"
import { adjustBalance } from "@/lib/actions/leaves"
import { userWith } from "@/lib/auth/session"
import { getDb, schema } from "@/lib/db"
import { annualBalance, leaveTypes } from "@/lib/leave-data"
import { todayRiyadh } from "@/lib/time"
import { T } from "@/lib/terms"

const L = T.leaves

export default async function BalancesPage() {
  const { allowed } = await userWith("leaves.manage")
  if (!allowed) return <Page><Forbidden /></Page>

  const year = Number(todayRiyadh().slice(0, 4))
  const [types, employees] = await Promise.all([
    leaveTypes(),
    getDb()
      .select()
      .from(schema.employees)
      .where(eq(schema.employees.status, "active"))
      .orderBy(asc(schema.employees.nameAr)),
  ])
  const annual = types.find((t) => t.kind === "annual")
  const rows = annual
    ? await Promise.all(employees.map(async (e) => ({ e, b: await annualBalance(e, annual, year) })))
    : []

  return (
    <Page width="wide">
      <PageHeader title={L.balances} description={L.balanceTitle(String(year))} />
      <Card>
        <CardContent className="pt-6">
          {!annual || rows.length === 0 ? (
            <EmptyState text={T.employee.empty} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{T.approvals.requester}</TableHead>
                  <TableHead>{L.entitled}</TableHead>
                  <TableHead>{L.carried}</TableHead>
                  <TableHead>{L.used}</TableHead>
                  <TableHead>{L.pending}</TableHead>
                  <TableHead>{L.available}</TableHead>
                  <TableHead>{L.adjust.title}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(({ e, b }) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium">{e.nameAr}</TableCell>
                    <TableCell><Days value={b.entitled} /></TableCell>
                    <TableCell><Days value={b.carried + b.adjusted} /></TableCell>
                    <TableCell><Days value={b.used} /></TableCell>
                    <TableCell><Days value={b.pending} /></TableCell>
                    <TableCell className="font-semibold"><Days value={b.available} /></TableCell>
                    <TableCell>
                      <ActionForm action={adjustBalance.bind(null, e.id, annual.id, year)} className="gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <label htmlFor={`adj-${e.id}`} className="sr-only">
                            {L.adjust.days}
                          </label>
                          <Input
                            id={`adj-${e.id}`}
                            name="days"
                            type="number"
                            step="0.5"
                            dir="ltr"
                            className="w-24"
                            title={L.adjust.hint}
                          />
                          <SubmitBar label={T.actions.save} pendingLabel={T.loading.saving} size="sm" variant="outline" />
                        </div>
                      </ActionForm>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <p className="mt-4 text-sm text-muted-foreground">{L.adjust.hint}</p>
        </CardContent>
      </Card>
    </Page>
  )
}
