"use server"

import { revalidatePath } from "next/cache"
import { eq } from "drizzle-orm"

import { audit } from "@/lib/audit"
import { assertPermission } from "@/lib/auth/session"
import { getDb, schema } from "@/lib/db"
import { newId } from "@/lib/ids"
import { T } from "@/lib/terms"
import { enqueueWalletUpdate } from "@/lib/wallet/queue"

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
  if (id && data.parentId) {
    // لا حلقة في الهيكل: لا يكون القسم أعلى من أحد أسلافه
    const all = await db.select({ id: schema.departments.id, parentId: schema.departments.parentId }).from(schema.departments)
    const parentOf = new Map(all.map((d) => [d.id, d.parentId]))
    const seen = new Set<string>()
    for (let p: string | null | undefined = data.parentId; p; p = parentOf.get(p)) {
      if (p === id) return { ok: false, fieldErrors: { parentId: T.departments.cycle } }
      if (seen.has(p)) break
      seen.add(p)
    }
  }
  if (id) {
    const before = await db.query.departments.findFirst({ where: eq(schema.departments.id, id) })
    await db.update(schema.departments).set({ ...data, nameAr: data.nameAr }).where(eq(schema.departments.id, id))
    if (before && before.nameAr !== data.nameAr) {
      // اسم القسم على بطاقات أعضائه في المحفظة
      const members = await db.select({ id: schema.employees.id }).from(schema.employees).where(eq(schema.employees.departmentId, id))
      await enqueueWalletUpdate(members.map((m) => m.id))
    }
  } else {
    id = newId("dep_")
    await db.insert(schema.departments).values({ ...data, id, nameAr: data.nameAr })
  }
  await audit({ actorId: actor.userId, action: "department.save", entity: "department", entityId: id, after: data })
  revalidatePath("/departments")
  return { ok: true, message: T.success.saved }
}
