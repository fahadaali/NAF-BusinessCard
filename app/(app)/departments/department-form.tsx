"use client"

import * as React from "react"

import { useSubmit } from "@/components/common/action-form"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Field } from "@/components/common/field"
import type { DepartmentState } from "@/lib/actions/departments"
import { T } from "@/lib/terms"

type Option = { id: string; label: string }

export function DepartmentForm({
  action,
  values,
  departments,
  employees,
  idPrefix,
  submitLabel,
}: {
  action: (state: DepartmentState, formData: FormData) => Promise<DepartmentState>
  values?: { nameAr?: string; parentId?: string | null; headEmployeeId?: string | null }
  departments: Option[]
  employees: Option[]
  idPrefix: string
  submitLabel: string
}) {
  const [state, formAction, pending] = React.useActionState(action, { ok: false })
  const onSubmit = useSubmit(formAction)
  const ref = React.useRef<HTMLFormElement>(null)
  // نجح الحفظ: يُفرَّغ النموذج لإدخالٍ جديد؛ وعند الخطأ يبقى ما كُتب
  React.useEffect(() => {
    if (state.ok) ref.current?.reset()
  }, [state])
  return (
    <form ref={ref} onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
      <Field label={T.departments.name} htmlFor={`${idPrefix}-name`} error={state.fieldErrors?.nameAr}>
        <Input id={`${idPrefix}-name`} name="nameAr" defaultValue={values?.nameAr ?? ""} />
      </Field>
      <Field label={T.departments.parent} htmlFor={`${idPrefix}-parent`} error={state.fieldErrors?.parentId}>
        <Select id={`${idPrefix}-parent`} name="parentId" defaultValue={values?.parentId ?? ""}>
          <option value="">{T.employee.opt.none}</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={T.departments.head} htmlFor={`${idPrefix}-head`}>
        <Select id={`${idPrefix}-head`} name="headEmployeeId" defaultValue={values?.headEmployeeId ?? ""}>
          <option value="">{T.employee.opt.none}</option>
          {employees.map((e) => (
            <option key={e.id} value={e.id}>
              {e.label}
            </option>
          ))}
        </Select>
      </Field>
      <div className="flex items-center gap-2">
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? T.loading.saving : submitLabel}
        </Button>
        <span role="status" className="sr-only">
          {state.message}
        </span>
      </div>
    </form>
  )
}
