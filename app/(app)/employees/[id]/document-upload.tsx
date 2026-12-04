"use client"

import * as React from "react"

import { useSubmit } from "@/components/common/action-form"
import { Upload } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Field, FieldGrid } from "@/components/common/field"
import type { EmployeeFormState } from "@/lib/actions/employees"
import { T } from "@/lib/terms"

const D = T.employee.docs

export function DocumentUpload({
  action,
}: {
  action: (state: EmployeeFormState, formData: FormData) => Promise<EmployeeFormState>
}) {
  const [state, formAction, pending] = React.useActionState(action, { ok: false })
  const onSubmit = useSubmit(formAction)
  const ref = React.useRef<HTMLFormElement>(null)
  // نجح الحفظ: يُفرَّغ النموذج لإدخالٍ جديد؛ وعند الخطأ يبقى ما كُتب
  React.useEffect(() => {
    if (state.ok) ref.current?.reset()
  }, [state])
  const err = state.fieldErrors ?? {}
  return (
    <form ref={ref} onSubmit={onSubmit} className="flex flex-col gap-4">
      <FieldGrid>
        <Field label={T.fields.title} htmlFor="doc-title" error={err.title}>
          <Input id="doc-title" name="title" />
        </Field>
        <Field label={D.kind} htmlFor="doc-kind" error={err.kind}>
          <Select id="doc-kind" name="kind" defaultValue="other">
            {(["id", "passport", "contract", "certificate", "other"] as const).map((k) => (
              <option key={k} value={k}>
                {D[k]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={D.expiresOn} htmlFor="doc-expires">
          <Input id="doc-expires" name="expiresOn" type="date" />
        </Field>
        <Field label={T.actions.chooseFile} htmlFor="doc-file" error={err.file}>
          <Input id="doc-file" name="file" type="file" accept="application/pdf,image/png,image/jpeg" />
        </Field>
      </FieldGrid>
      <div className="flex items-center gap-3">
        <Button type="submit" variant="outline" disabled={pending}>
          <Upload aria-hidden="true" />
          {pending ? T.loading.uploading : T.actions.upload}
        </Button>
        <span role="status" className="text-sm text-muted-foreground">
          {state.message}
        </span>
      </div>
    </form>
  )
}
