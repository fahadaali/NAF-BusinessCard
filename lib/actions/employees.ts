"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { and, eq, ne, sql } from "drizzle-orm"
import { z } from "zod"

import { audit } from "@/lib/audit"
import { assertPermission } from "@/lib/auth/session"
import { getDb, getEnv, schema } from "@/lib/db"
import { newId, nowEpoch } from "@/lib/ids"
import { enqueueWalletUpdate } from "@/lib/wallet/queue"
import { T } from "@/lib/terms"
import { slugify } from "@/lib/slug"
import { storePhoto } from "@/lib/photo"
import { TERMINATION_REASONS } from "@/lib/settlement"

const optionalText = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional()
const optionalDate = z
  .string()
  .trim()
  .regex(/^(\d{4}-\d{2}-\d{2})?$/)
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional()

const employeeInput = z.object({
  employeeNo: z.string().trim().min(1, T.errors.required),
  email: z.string().trim().toLowerCase().email(T.errors.email),
  nameAr: z.string().trim().min(1, T.errors.required),
  nameEn: optionalText,
  titleAr: optionalText,
  titleEn: optionalText,
  departmentId: optionalText,
  managerId: optionalText,
  shiftId: optionalText,
  mobile: optionalText,
  workPhone: optionalText,
  nationality: optionalText,
  idType: z.enum(["national", "iqama", ""]).transform((v) => v || null).optional(),
  idNumber: optionalText,
  idExpiry: optionalDate,
  passportNo: optionalText,
  passportExpiry: optionalDate,
  birthDate: optionalDate,
  gender: z.enum(["male", "female", ""]).transform((v) => v || null).optional(),
  hireDate: optionalDate,
  contractType: z.enum(["fixed", "indefinite", ""]).transform((v) => v || null).optional(),
  contractEnd: optionalDate,
  status: z.enum(["active", "suspended", "terminated"]).default("active"),
  terminationDate: optionalDate,
  terminationReason: z
    .enum([...TERMINATION_REASONS, ""])
    .transform((v) => v || null)
    .optional(),
  iban: optionalText,
  bankName: optionalText,
  gosiClass: z
    .enum(["saudi_old", "saudi_new", "non_saudi", "exempt", ""])
    .transform((v) => v || null)
    .optional(),
  gosiApplicable: z
    .string()
    .optional()
    .transform((v) => (v === "on" || v === "1" ? 1 : 0)),
  cardCategoryId: optionalText,
})
  // فئة التأمينات هي المرجع؛ العمود القديم gosiApplicable يُشتقّ منها متى حُدّدت
  .transform((d) => (d.gosiClass ? { ...d, gosiApplicable: d.gosiClass === "exempt" ? 0 : 1 } : d))
  // انتهاء الخدمة: تاريخه وسببه معاً، ولا يسبق التعيين؛ ويُمحيان إن لم تكن الحالة منتهية
  .superRefine((d, ctx) => {
    if (d.status !== "terminated") return
    if (!d.terminationDate) ctx.addIssue({ code: "custom", path: ["terminationDate"], message: T.errors.required })
    if (!d.terminationReason) ctx.addIssue({ code: "custom", path: ["terminationReason"], message: T.errors.required })
    if (d.terminationDate && d.hireDate && d.terminationDate < d.hireDate) {
      ctx.addIssue({ code: "custom", path: ["terminationDate"], message: T.employee.errors.terminationBeforeHire })
    }
  })
  .transform((d) => (d.status === "terminated" ? d : { ...d, terminationDate: null, terminationReason: null }))

export type EmployeeFormState = {
  ok: boolean
  message?: string
  fieldErrors?: Record<string, string>
}

function parse(formData: FormData) {
  const raw: Record<string, string> = {}
  for (const [k, v] of formData.entries()) if (typeof v === "string") raw[k] = v
  return employeeInput.safeParse(raw)
}

function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0])
    out[key] ??= issue.message.startsWith("Invalid") ? T.errors.required : issue.message
  }
  return out
}

async function uniqueness(email: string, employeeNo: string, exceptId?: string) {
  const db = getDb()
  const notSelf = exceptId ? ne(schema.employees.id, exceptId) : sql`1 = 1`
  const [byEmail, byNo] = await Promise.all([
    db.query.employees.findFirst({ where: and(eq(schema.employees.email, email), notSelf) }),
    db.query.employees.findFirst({ where: and(eq(schema.employees.employeeNo, employeeNo), notSelf) }),
  ])
  const errors: Record<string, string> = {}
  if (byEmail) errors.email = T.employee.errors.duplicateEmail
  if (byNo) errors.employeeNo = T.employee.errors.duplicateNo
  return errors
}

async function uniqueSlug(base: string, exceptId?: string): Promise<string> {
  const db = getDb()
  let slug = base || newId().slice(-8)
  for (let i = 2; ; i++) {
    const hit = await db.query.employees.findFirst({ where: eq(schema.employees.cardSlug, slug) })
    if (!hit || hit.id === exceptId) return slug
    slug = `${base}-${i}`
  }
}

export async function createEmployee(_: EmployeeFormState, formData: FormData): Promise<EmployeeFormState> {
  const actor = await assertPermission("employees.manage")
  const parsed = parse(formData)
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) }
  const data = parsed.data

  const dup = await uniqueness(data.email, data.employeeNo)
  if (Object.keys(dup).length) return { ok: false, fieldErrors: dup }

  const id = newId("emp_")
  const cardSlug = await uniqueSlug(slugify(data.nameEn ?? "") || slugify(data.employeeNo) || "card")
  const photoKey = await storePhoto(id, formData)

  await getDb()
    .insert(schema.employees)
    .values({ ...data, id, cardSlug, photoKey })
  await audit({ actorId: actor.userId, action: "employee.create", entity: "employee", entityId: id, after: data })
  revalidatePath("/employees")
  redirect(`/employees/${id}`)
}

export async function updateEmployee(
  id: string,
  _: EmployeeFormState,
  formData: FormData,
): Promise<EmployeeFormState> {
  const actor = await assertPermission("employees.manage")
  const parsed = parse(formData)
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) }
  const data = parsed.data

  const db = getDb()
  const before = await db.query.employees.findFirst({ where: eq(schema.employees.id, id) })
  if (!before) return { ok: false, message: T.errors.notFound }
  if (data.managerId === id) data.managerId = null

  const dup = await uniqueness(data.email, data.employeeNo, id)
  if (Object.keys(dup).length) return { ok: false, fieldErrors: dup }

  const photoKey = (await storePhoto(id, formData)) ?? before.photoKey
  await db
    .update(schema.employees)
    .set({ ...data, photoKey, updatedAt: nowEpoch() })
    .where(eq(schema.employees.id, id))
  await audit({ actorId: actor.userId, action: "employee.update", entity: "employee", entityId: id, before, after: data })

  // ما يظهر على البطاقة تغيّر؟ حدّث بطاقة المحفظة.
  const cardFields = ["nameAr", "nameEn", "titleAr", "titleEn", "departmentId", "mobile", "workPhone", "email", "cardCategoryId", "status"] as const
  if (cardFields.some((f) => before[f] !== data[f]) || photoKey !== before.photoKey) {
    await enqueueWalletUpdate([id])
  }

  revalidatePath(`/employees/${id}`)
  revalidatePath("/employees")
  return { ok: true, message: T.success.saved }
}

/* ── عناصر الراتب ── */

const salaryInput = z.object({
  basic: z.coerce.number().min(0),
  housing: z.coerce.number().min(0),
  transport: z.coerce.number().min(0),
  other: z.coerce.number().min(0),
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
})

/** يحفظ عناصر الراتب الحالية بالريال ويخزّنها بالهللة. */
export async function saveSalary(employeeId: string, _: EmployeeFormState, formData: FormData): Promise<EmployeeFormState> {
  const actor = await assertPermission("payroll.manage")
  const parsed = salaryInput.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) }
  const { effectiveFrom, ...amounts } = parsed.data

  const db = getDb()
  const before = await db.select().from(schema.salaryComponents).where(eq(schema.salaryComponents.employeeId, employeeId))
  await db.delete(schema.salaryComponents).where(eq(schema.salaryComponents.employeeId, employeeId))
  const rows = (Object.entries(amounts) as [string, number][])
    .filter(([, v]) => v > 0)
    .map(([kind, v]) => ({
      id: newId("sal_"),
      employeeId,
      kind,
      amount: Math.round(v * 100),
      effectiveFrom,
    }))
  if (rows.length) await db.insert(schema.salaryComponents).values(rows)
  await audit({ actorId: actor.userId, action: "salary.update", entity: "employee", entityId: employeeId, before, after: rows })
  revalidatePath(`/employees/${employeeId}`)
  return { ok: true, message: T.success.saved }
}

/* ── المستندات ── */

const DOC_KINDS = ["id", "passport", "contract", "certificate", "other"] as const
const DOC_TYPES = ["application/pdf", "image/png", "image/jpeg"]

export async function uploadDocument(employeeId: string, _: EmployeeFormState, formData: FormData): Promise<EmployeeFormState> {
  const actor = await assertPermission("employees.manage")
  const file = formData.get("file")
  const kind = String(formData.get("kind") ?? "other")
  const title = String(formData.get("title") ?? "").trim()
  const expiresOn = String(formData.get("expiresOn") ?? "").trim() || null

  if (!(file instanceof File) || file.size === 0) return { ok: false, fieldErrors: { file: T.errors.required } }
  if (file.size > 10 * 1024 * 1024) return { ok: false, fieldErrors: { file: T.errors.fileTooLarge } }
  if (!DOC_TYPES.includes(file.type)) return { ok: false, fieldErrors: { file: T.errors.unsupportedDoc } }
  if (!title) return { ok: false, fieldErrors: { title: T.errors.required } }
  if (!(DOC_KINDS as readonly string[]).includes(kind)) return { ok: false, fieldErrors: { kind: T.errors.required } }

  const id = newId("doc_")
  const key = `documents/${employeeId}/${id}`
  await getEnv().FILES.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type },
    customMetadata: { filename: encodeURIComponent(file.name) },
  })
  await getDb().insert(schema.employeeDocuments).values({
    id,
    employeeId,
    kind,
    title,
    fileKey: key,
    expiresOn,
    uploadedBy: actor.userId,
  })
  await audit({ actorId: actor.userId, action: "document.upload", entity: "employee", entityId: employeeId, after: { id, kind, title } })
  revalidatePath(`/employees/${employeeId}`)
  return { ok: true, message: T.employee.docs.uploaded }
}

/* ── الاستيراد ── */

export interface ImportState {
  ok: boolean
  message?: string
  rowErrors?: string[]
}

export async function importEmployees(_: ImportState, formData: FormData): Promise<ImportState> {
  const actor = await assertPermission("employees.manage")
  const file = formData.get("file")
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: T.errors.required }
  if (!/\.csv$/i.test(file.name)) return { ok: false, message: T.employee.import.unsupported }
  if (file.size > 2 * 1024 * 1024) return { ok: false, message: T.errors.fileTooLarge }

  const { parseCsv } = await import("@/lib/csv")
  const { isolate } = await import("@/lib/format")
  const { EMPLOYEE_COLUMNS } = await import("@/lib/employee-columns")
  let rows: string[][]
  try {
    rows = parseCsv(await file.text())
  } catch {
    return { ok: false, message: T.employee.import.unreadable }
  }
  const header = rows.shift()?.map((h) => h.trim().toLowerCase()) ?? []
  if (!["employee_no", "email", "name_ar"].every((c) => header.includes(c))) {
    return { ok: false, message: T.employee.import.unreadable }
  }

  const db = getDb()
  const departments = await db.select().from(schema.departments)
  const deptByName = new Map(departments.map((d) => [d.nameAr.trim(), d.id]))
  const existing = await db.select().from(schema.employees)
  const byNo = new Map(existing.map((e) => [e.employeeNo, e]))

  const rowErrors: string[] = []
  const pendingManagers: { id: string; managerNo: string }[] = []
  let created = 0
  let updated = 0
  const touched: string[] = []

  for (let i = 0; i < rows.length; i++) {
    const rec: Record<string, string> = {}
    header.forEach((h, j) => {
      if ((EMPLOYEE_COLUMNS as readonly string[]).includes(h)) rec[h] = (rows[i][j] ?? "").trim()
    })
    const line = String(i + 2)

    let departmentId: string | null = null
    if (rec.department) {
      departmentId = deptByName.get(rec.department) ?? null
      if (!departmentId) {
        departmentId = newId("dep_")
        await db.insert(schema.departments).values({ id: departmentId, nameAr: rec.department })
        deptByName.set(rec.department, departmentId)
      }
    }

    const form = new FormData()
    const map: Record<string, string> = {
      employee_no: "employeeNo", email: "email", name_ar: "nameAr", name_en: "nameEn",
      title_ar: "titleAr", title_en: "titleEn", mobile: "mobile", work_phone: "workPhone",
      nationality: "nationality", id_type: "idType", id_number: "idNumber", id_expiry: "idExpiry",
      passport_no: "passportNo", passport_expiry: "passportExpiry", birth_date: "birthDate",
      gender: "gender", hire_date: "hireDate", contract_type: "contractType",
      contract_end: "contractEnd", iban: "iban", bank_name: "bankName",
    }
    // موظفٌ موجود: الخلية الفارغة أو العمود الغائب يُبقيان القيمة كما هي، ولا يُمسح إلا ما كُتب
    const prior = byNo.get(rec.employee_no ?? "") as Record<string, unknown> | undefined
    const provided = new Set<string>()
    for (const [col, key] of Object.entries(map)) {
      if (rec[col]) provided.add(key)
      form.set(key, rec[col] || (prior?.[key] == null ? "" : String(prior[key])))
    }
    if (rec.department) provided.add("departmentId")
    form.set("departmentId", departmentId ?? (prior?.departmentId as string | null) ?? "")
    form.set("gosiApplicable", "1")
    const parsed = parse(form)
    if (!parsed.success) {
      const first = Object.entries(fieldErrors(parsed.error))[0]
      const label = (T.employee.f as Record<string, string>)[first[0]] ?? first[0]
      rowErrors.push(T.employee.import.rowError(isolate(line), `${label}: ${first[1]}`))
      continue
    }
    const data = parsed.data
    const current = byNo.get(data.employeeNo)
    const clash = existing.find((e) => e.email === data.email && e.id !== current?.id)
    if (clash) {
      rowErrors.push(T.employee.import.rowError(isolate(line), T.employee.errors.duplicateEmail))
      continue
    }

    if (current) {
      const patch = Object.fromEntries(Object.entries(data).filter(([k]) => provided.has(k)))
      if (Object.keys(patch).length) {
        await db
          .update(schema.employees)
          .set({ ...patch, updatedAt: nowEpoch() })
          .where(eq(schema.employees.id, current.id))
        touched.push(current.id)
      }
      updated++
      if (rec.manager_employee_no) pendingManagers.push({ id: current.id, managerNo: rec.manager_employee_no })
    } else {
      const id = newId("emp_")
      const cardSlug = await uniqueSlug(slugify(data.nameEn ?? "") || slugify(data.employeeNo) || "card")
      await db.insert(schema.employees).values({ ...data, id, cardSlug, managerId: null })
      const row = { ...data, id } as unknown as (typeof existing)[number]
      byNo.set(data.employeeNo, row)
      existing.push(row)
      created++
      if (rec.manager_employee_no) pendingManagers.push({ id, managerNo: rec.manager_employee_no })
    }
  }

  // المدير بعد إدخال الكل: قد يأتي سطره بعد سطر تابعه.
  for (const { id, managerNo } of pendingManagers) {
    const manager = byNo.get(managerNo)
    if (manager && manager.id !== id) {
      await db.update(schema.employees).set({ managerId: manager.id }).where(eq(schema.employees.id, id))
    }
  }

  if (created + updated === 0) return { ok: false, message: T.employee.import.noValidRow, rowErrors }
  await enqueueWalletUpdate(touched)
  await audit({ actorId: actor.userId, action: "employee.import", entity: "employee", after: { created, updated, errors: rowErrors.length } })
  revalidatePath("/employees")
  const { formatNumber } = await import("@/lib/format")
  return {
    ok: true,
    message: T.employee.import.done(isolate(formatNumber(created)), isolate(formatNumber(updated))),
    rowErrors,
  }
}
