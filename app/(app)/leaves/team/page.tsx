import { and, asc, eq, gte, inArray, lte } from "drizzle-orm"

import { Page } from "@/components/ui/app-shell"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Days } from "@/components/common/days"
import { EmptyState } from "@/components/common/empty-state"
import { Forbidden } from "@/components/common/forbidden"
import { PageHeader } from "@/components/common/page-header"
import { StatusBadge } from "@/components/common/status-badge"
import { can } from "@/lib/auth/roles"
import { userWith } from "@/lib/auth/session"
import { getDb, schema } from "@/lib/db"
import { formatDate } from "@/lib/format"
import { addDays } from "@/lib/leave"
import { todayRiyadh } from "@/lib/time"
import { T } from "@/lib/terms"

const L = T.leaves

/** غياب الفريق في الأيام الثلاثين القادمة: المدير لفريقه المباشر، والموارد البشرية للجميع. */
export default async function TeamLeavesPage() {
  const { user, allowed } = await userWith("team.view")
  if (!allowed) return <Page><Forbidden /></Page>

  const today = todayRiyadh()
  const until = addDays(today, 30)
  const all = can(user.role, "employees.view")

  const rows = await getDb()
    .select({ leave: schema.leaveRequests, typeName: schema.leaveTypes.nameAr, employeeName: schema.employees.nameAr })
    .from(schema.leaveRequests)
    .innerJoin(schema.leaveTypes, eq(schema.leaveTypes.id, schema.leaveRequests.leaveTypeId))
    .innerJoin(schema.employees, eq(schema.employees.id, schema.leaveRequests.employeeId))
    .where(
      and(
        inArray(schema.leaveRequests.status, ["pending", "approved"]),
        lte(schema.leaveRequests.startDate, until),
        gte(schema.leaveRequests.endDate, today),
        all ? undefined : eq(schema.employees.managerId, user.employee.id),
      ),
    )
    .orderBy(asc(schema.leaveRequests.startDate))

  return (
    <Page width="wide">
      <PageHeader title={L.team} description={L.teamHint} />
      <Card>
        <CardContent className="pt-6">
          {rows.length === 0 ? (
            <EmptyState text={L.teamEmpty} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{T.approvals.requester}</TableHead>
                  <TableHead>{L.type}</TableHead>
                  <TableHead>{L.period}</TableHead>
                  <TableHead>{L.days}</TableHead>
                  <TableHead>{T.fields.status}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(({ leave: l, typeName, employeeName }) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-medium">{employeeName}</TableCell>
                    <TableCell>{typeName}</TableCell>
                    <TableCell>
                      <bdi>{formatDate(l.startDate)}</bdi> – <bdi>{formatDate(l.endDate)}</bdi>
                    </TableCell>
                    <TableCell><Days value={l.days} /></TableCell>
                    <TableCell><StatusBadge status={l.status} /></TableCell>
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
