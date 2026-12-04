"use client"

import * as React from "react"

import { Input as UiInput, type InputProps } from "@/components/ui/input"
import { Select as UiSelect, type SelectProps } from "@/components/ui/select"
import { Textarea as UiTextarea, type TextareaProps } from "@/components/ui/textarea"
import { FieldA11yContext } from "@/components/common/action-form"

// حقول الإدخال للصفحات الخادمية داخل FormField: تقرأ aria-invalid
// وaria-describedby من سياق الحقل، فيُعلَن الخطأ عند عنصره نفسه.
function useA11y() {
  const { invalid, describedBy } = React.useContext(FieldA11yContext)
  return { "aria-invalid": invalid, "aria-describedby": describedBy }
}

export function Input(props: InputProps) {
  return <UiInput {...useA11y()} {...props} />
}

export function Select(props: SelectProps) {
  return <UiSelect {...useA11y()} {...props} />
}

export function Textarea(props: TextareaProps) {
  return <UiTextarea {...useA11y()} {...props} />
}
