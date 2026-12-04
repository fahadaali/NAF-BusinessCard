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

type Dept = typeof schema.departments.$inferSelect

/** الهيكل شجرةً: الجذور ما لا قسم أعلى له. المجموعة seen تمنع الدوران في بيانات قديمة. */
function OrgTree({
  parentId,
  departments,
  names,
  counts,
  seen,
}: {
  parentId: string | null
  departments: Dept[]
  names: Map<string, string>
  counts: Map<string, number>
  seen: Set<string>
}) {
  const known = new Set(departments.map((d) => d.id))
  const children = departments.filter((d) =>
    parentId === null ? !d.parentId || !known.has(d.parentId) : d.parentId === parentId,
  ).filter((d) => !seen.has(d.id))
  if (!children.length) return null
  return (
    <ul className={parentId ? "flex flex-col gap-2 border-s border-border ps-4 mt-2" : "flex flex-col gap-3"}>
      {children.map((d) => {
        seen.add(d.id)
        return (
          <li key={d.id}>
            <div className="flex flex-wrap items-baseline gap-x-3">
              <span className="font-medium">{d.nameAr}</span>
              <span className="text-sm text-muted-foreground">
                {(d.headEmployeeId && names.get(d.headEmployeeId)) || T.departments.noHead}
                {" · "}
                {T.departments.count}: <bdi className="tabular-nums">{formatNumber(counts.get(d.id) ?? 0)}</bdi>
              </span>
            </div>
            <OrgTree parentId={d.id} departments={departments} names={names} counts={counts} seen={seen} />
          </li>
        )
      })}
    </ul>
  )
}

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
        {departments.length ? (
          <Card>
            <CardHeader>
              <CardTitle>{T.departments.chart}</CardTitle>
            </CardHeader>
            <CardContent>
              <OrgTree
                parentId={null}
                departments={departments}
                names={new Map(employees.map((e) => [e.id, e.nameAr]))}
                counts={counts}
                seen={new Set()}
              />
            </CardContent>
          </Card>
        ) : null}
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
