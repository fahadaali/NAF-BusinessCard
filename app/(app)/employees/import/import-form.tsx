"use client"

import * as React from "react"
import { Import } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field } from "@/components/common/field"
import { importEmployees, type ImportState } from "@/lib/actions/employees"
import { T } from "@/lib/terms"

export function ImportForm() {
  const [state, action, pending] = React.useActionState<ImportState, FormData>(importEmployees, { ok: false })
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label={T.actions.chooseFile} htmlFor="import-file" hint={T.employee.import.hint}>
        <Input id="import-file" name="file" type="file" accept=".csv,text/csv" required />
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          <Import aria-hidden="true" />
          {pending ? T.loading.importing : T.actions.import}
        </Button>
      </div>
      <div role="status" className="flex flex-col gap-1 text-sm">
        {state.message ? <p className={state.ok ? "" : "text-destructive"}>{state.message}</p> : null}
        {state.rowErrors?.map((e) => (
          <p key={e} className="text-muted-foreground">
            {e}
          </p>
        ))}
      </div>
    </form>
  )
}
