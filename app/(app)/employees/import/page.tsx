import { Download } from "lucide-react"

import { Page } from "@/components/ui/app-shell"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Forbidden } from "@/components/common/forbidden"
import { PageHeader } from "@/components/common/page-header"
import { userWith } from "@/lib/auth/session"
import { T } from "@/lib/terms"
import { ImportForm } from "./import-form"

export default async function ImportPage() {
  const { allowed } = await userWith("employees.manage")
  if (!allowed) return <Page><Forbidden /></Page>
  return (
    <Page>
      <PageHeader
        title={T.employee.import.title}
        actions={
          <Button variant="outline" asChild>
            <a href="/api/employees/template">
              <Download aria-hidden="true" />
              {T.actions.downloadTemplate}
            </a>
          </Button>
        }
      />
      <Card>
        <CardContent className="pt-6">
          <ImportForm />
        </CardContent>
      </Card>
    </Page>
  )
}
