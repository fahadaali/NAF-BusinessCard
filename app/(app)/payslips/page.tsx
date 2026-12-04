import { and, desc, eq } from "drizzle-orm"
import { FileDown } from "lucide-react"

import { Page } from "@/components/ui/app-shell"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EmptyState } from "@/components/common/empty-state"
import { PageHeader } from "@/components/common/page-header"
import { Money } from "@/components/money"
import { requireUser } from "@/lib/auth/session"
import { getDb, schema } from "@/lib/db"
import { formatMonth } from "@/lib/format"
import { T } from "@/lib/terms"

const P = T.payroll

/** قسائم الموظف: من المسيرات المقفلة وحدها. */
export default async function PayslipsPage() {
  const user = await requireUser()
  const rows = await getDb()
    .select({ month: schema.payrollRuns.month, net: schema.payrollItems.net })
    .from(schema.payrollItems)
    .innerJoin(schema.payrollRuns, eq(schema.payrollRuns.id, schema.payrollItems.runId))
    .where(and(eq(schema.payrollItems.employeeId, user.employee.id), eq(schema.payrollRuns.status, "closed")))
    .orderBy(desc(schema.payrollRuns.month))

  return (
    <Page>
      <PageHeader title={P.payslip.mine} />
      <Card>
        <CardContent className="pt-6">
          {rows.length === 0 ? (
            <EmptyState text={P.payslip.empty} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{P.month}</TableHead>
                  <TableHead>{P.net}</TableHead>
                  <TableHead>
                    <span className="sr-only">{P.payslip.open}</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.month}>
                    <TableCell>
                      <bdi className="tabular-nums">{formatMonth(`${r.month}-01`)}</bdi>
                    </TableCell>
                    <TableCell>
                      <Money value={r.net / 100} />
                    </TableCell>
                    <TableCell>
                      <Button asChild variant="ghost" size="sm">
                        <a href={`/payslips/${r.month}`} target="_blank" rel="noopener">
                          <FileDown aria-hidden="true" />
                          {P.payslip.open}
                        </a>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </Page>
  )
}
