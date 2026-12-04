"use client"

import * as React from "react"

import { useSubmit } from "@/components/common/action-form"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field, FieldGrid } from "@/components/common/field"
import type { EmployeeFormState } from "@/lib/actions/employees"
import { T } from "@/lib/terms"

const S = T.employee.salary

/** القيم بالريال في النموذج، والخادم يخزّنها بالهللة. */
export function SalaryForm({
  action,
  values,
}: {
  action: (state: EmployeeFormState, formData: FormData) => Promise<EmployeeFormState>
  values: { basic: number; housing: number; transport: number; other: number; effectiveFrom: string }
}) {
  const [state, formAction, pending] = React.useActionState(action, { ok: false })
  const onSubmit = useSubmit(formAction)
  const err = state.fieldErrors ?? {}
  const amount = (name: "basic" | "housing" | "transport" | "other", label: string) => (
    <Field label={label} htmlFor={`salary-${name}`} error={err[name]}>
      <Input
        id={`salary-${name}`}
        name={name}
        type="number"
        min={0}
        step="0.01"
        dir="ltr"
        className="tabular-nums"
        defaultValue={values[name] || ""}
      />
    </Field>
  )
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <FieldGrid>
        {amount("basic", S.basic)}
        {amount("housing", S.housing)}
        {amount("transport", S.transport)}
        {amount("other", S.other)}
        <Field label={S.effectiveFrom} htmlFor="salary-effective" error={err.effectiveFrom}>
          <Input id="salary-effective" name="effectiveFrom" type="date" required defaultValue={values.effectiveFrom} />
        </Field>
      </FieldGrid>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? T.loading.saving : T.actions.save}
        </Button>
        <span role="status" className="text-sm text-muted-foreground">
          {state.message}
        </span>
      </div>
    </form>
  )
}
