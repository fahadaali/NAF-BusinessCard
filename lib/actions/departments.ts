"use server"

import { revalidatePath } from "next/cache"
import { eq } from "drizzle-orm"

import { audit } from "@/lib/audit"
import { assertPermission } from "@/lib/auth/session"
import { getDb, schema } from "@/lib/db"
import { newId } from "@/lib/ids"
import { T } from "@/lib/terms"

export interface DepartmentState {
  ok: boolean
  message?: string
  fieldErrors?: Record<string, string>
}

function read(formData: FormData) {
  const s = (k: string) => String(formData.get(k) ?? "").trim() || null
  return { nameAr: s("nameAr"), parentId: s("parentId"), headEmployeeId: s("headEmployeeId") }
}

export async function saveDepartment(id: string | null, _: DepartmentState, formData: FormData): Promise<DepartmentState> {
  const actor = await assertPermission("employees.manage")
  const data = read(formData)
  if (!data.nameAr) return { ok: false, fieldErrors: { nameAr: T.errors.required } }
  if (id && data.parentId === id) data.parentId = null

  const db = getDb()
  if (id) {
    await db.update(schema.departments).set({ ...data, nameAr: data.nameAr }).where(eq(schema.departments.id, id))
  } else {
    id = newId("dep_")
    await db.insert(schema.departments).values({ ...data, id, nameAr: data.nameAr })
  }
  await audit({ actorId: actor.userId, action: "department.save", entity: "department", entityId: id, after: data })
  revalidatePath("/departments")
  return { ok: true, message: T.success.saved }
}
