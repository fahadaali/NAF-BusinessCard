import { asc, eq } from "drizzle-orm"

import { Page } from "@/components/ui/app-shell"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { EmptyState } from "@/components/common/empty-state"
import { Forbidden } from "@/components/common/forbidden"
import { PageHeader } from "@/components/common/page-header"
import { saveDepartment } from "@/lib/actions/departments"
import { userWith } from "@/lib/auth/session"
import { getDb, schema } from "@/lib/db"
import { formatNumber } from "@/lib/format"
import { T } from "@/lib/terms"
import { DepartmentForm } from "./department-form"

export default async function DepartmentsPage() {
  const { allowed } = await userWith("employees.manage")
  if (!allowed) return <Page><Forbidden /></Page>

  const db = getDb()
  const [departments, employees] = await Promise.all([
    db.select().from(schema.departments).orderBy(asc(schema.departments.nameAr)),
    db
      .select({ id: schema.employees.id, nameAr: schema.employees.nameAr, departmentId: schema.employees.departmentId })
      .from(schema.employees)
      .where(eq(schema.employees.status, "active"))
      .orderBy(asc(schema.employees.nameAr)),
  ])
  const deptOptions = departments.map((d) => ({ id: d.id, label: d.nameAr }))
  const empOptions = employees.map((e) => ({ id: e.id, label: e.nameAr }))
  const counts = new Map<string, number>()
  for (const e of employees) if (e.departmentId) counts.set(e.departmentId, (counts.get(e.departmentId) ?? 0) + 1)

  return (
    <Page width="wide">
      <PageHeader title={T.departments.title} />
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{T.departments.add}</CardTitle>
          </CardHeader>
          <CardContent>
            <DepartmentForm
              action={saveDepartment.bind(null, null)}
              departments={deptOptions}
              employees={empOptions}
              idPrefix="new"
              submitLabel={T.actions.add}
            />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 flex flex-col gap-6">
            {departments.length === 0 ? (
              <EmptyState text={T.departments.empty} />
            ) : (
              departments.map((d) => (
                <div key={d.id} className="flex flex-col gap-2 border-b border-border pb-6 last:border-0 last:pb-0">
                  <p className="text-sm text-muted-foreground">
                    {T.departments.count}: <bdi>{formatNumber(counts.get(d.id) ?? 0)}</bdi>
                  </p>
                  <DepartmentForm
                    action={saveDepartment.bind(null, d.id)}
                    values={d}
                    departments={deptOptions.filter((o) => o.id !== d.id)}
                    employees={empOptions}
                    idPrefix={d.id}
                    submitLabel={T.actions.save}
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </Page>
  )
}
