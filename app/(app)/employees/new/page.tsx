import { Page } from "@/components/ui/app-shell"
import { Card, CardContent } from "@/components/ui/card"
import { Forbidden } from "@/components/common/forbidden"
import { PageHeader } from "@/components/common/page-header"
import { createEmployee } from "@/lib/actions/employees"
import { userWith } from "@/lib/auth/session"
import { employeeFormOptions } from "@/lib/employees"
import { T } from "@/lib/terms"
import { EmployeeForm } from "../employee-form"

export default async function NewEmployeePage() {
  const { allowed } = await userWith("employees.manage")
  if (!allowed) return <Page><Forbidden /></Page>
  const options = await employeeFormOptions()

  return (
    <Page>
      <PageHeader title={T.employee.add} />
      <Card>
        <CardContent className="pt-6">
          <EmployeeForm action={createEmployee} submitLabel={T.actions.add} values={{ status: "active" }} {...options} />
        </CardContent>
      </Card>
    </Page>
  )
}
