"use server"

import { revalidatePath } from "next/cache"
import { and, eq, ne } from "drizzle-orm"
import { createConfig, reportAccessChange } from "naf-auth"

import { audit } from "@/lib/audit"
import { assertPermission } from "@/lib/auth/session"
import { isRole } from "@/lib/auth/roles"
import { getDb, getEnv, schema } from "@/lib/db"
import { T } from "@/lib/terms"

export interface ActionResult {
  ok: boolean
  message: string
}

async function activeAdminCount(excludeUserId: string) {
  const rows = await getDb()
    .select({ id: schema.members.userId })
    .from(schema.members)
    .where(
      and(
        eq(schema.members.role, "admin"),
        eq(schema.members.isActive, 1),
        ne(schema.members.userId, excludeUserId),
      ),
    )
  return rows.length
}

/** يغيّر صلاحية عضو داخل المنصة ويبلّغ المركز بها للعرض. */
export async function setMemberRole(userId: string, role: string): Promise<ActionResult> {
  const actor = await assertPermission("settings.manage")
  if (!isRole(role)) return { ok: false, message: T.errors.server }

  const db = getDb()
  const member = await db.query.members.findFirst({ where: eq(schema.members.userId, userId) })
  if (!member) return { ok: false, message: T.errors.server }
  if (member.role === "admin" && role !== "admin" && (await activeAdminCount(userId)) === 0) {
    return { ok: false, message: T.errors.lastAdmin }
  }

  await db.update(schema.members).set({ role }).where(eq(schema.members.userId, userId))
  await audit({ actorId: actor.userId, action: "member.role", entity: "member", entityId: userId, before: member.role, after: role })
  revalidatePath("/settings/users")

  const env = getEnv()
  const reported = member.email
    ? await reportAccessChange(env, createConfig(env), { email: member.email, role }).catch(() => false)
    : false
  return reported
    ? { ok: true, message: T.success.permissionUpdated }
    : { ok: true, message: T.errors.reportRoleFailed }
}

/** يمنح الوصول أو يسحبه داخل المنصة ويبلّغ المركز. */
export async function setMemberActive(userId: string, active: boolean): Promise<ActionResult> {
  const actor = await assertPermission("settings.manage")
  const db = getDb()
  const member = await db.query.members.findFirst({ where: eq(schema.members.userId, userId) })
  if (!member) return { ok: false, message: T.errors.server }
  if (!active && member.role === "admin" && (await activeAdminCount(userId)) === 0) {
    return { ok: false, message: T.errors.lastAdmin }
  }

  await db.update(schema.members).set({ isActive: active ? 1 : 0 }).where(eq(schema.members.userId, userId))
  await audit({ actorId: actor.userId, action: active ? "member.grant" : "member.revoke", entity: "member", entityId: userId })
  revalidatePath("/settings/users")

  const env = getEnv()
  const reported = member.email
    ? await reportAccessChange(env, createConfig(env), {
        email: member.email,
        state: active ? "granted" : "revoked",
      }).catch(() => false)
    : false
  if (reported) return { ok: true, message: active ? T.success.userEnabled : T.success.userDisabled }
  return { ok: true, message: active ? T.errors.reportGrantFailed : T.errors.reportRevokeFailed }
}
