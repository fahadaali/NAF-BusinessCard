/** حال نموذجٍ بعد إجراء خادم. مشترك بين الإجراءات ومكوّن ActionForm. */
export type FormState = {
  ok: boolean
  message?: string
  fieldErrors?: Record<string, string>
  /** يتغيّر مع كل نجاح فيُفرَّغ النموذج */
  nonce?: number
}

export type FormAction = (state: FormState, formData: FormData) => Promise<FormState>

export const initialFormState: FormState = { ok: false }

export function done(message: string): FormState {
  return { ok: true, message, nonce: Date.now() }
}

export function fail(message: string, fieldErrors?: Record<string, string>): FormState {
  return { ok: false, message, fieldErrors }
}

export function str(formData: FormData, key: string): string {
  const v = formData.get(key)
  return typeof v === "string" ? v.trim() : ""
}

export function isDate(v: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(v)
}
