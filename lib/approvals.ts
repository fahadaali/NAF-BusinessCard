import "server-only"
import { and, asc, eq, inArray } from "drizzle-orm"

import type { CurrentUser } from "@/lib/auth/session"
import { getDb, schema } from "@/lib/db"
import { newId } from "@/lib/ids"
import { canAct, currentStep, planSteps, type ChainRole } from "@/lib/approvals-core"
import { can, isRole } from "@/lib/auth/roles"

export type SubjectType = "leave" | "request" | "attendance_correction"
export type ApprovalRow = typeof schema.approvals.$inferSelect

/** يبدأ مسار الاعتماد لموضوعٍ جديد. */
export async function startApproval(
  subjectType: SubjectType,
  subjectId: string,
  employee: { managerId: string | null },
  chain: ChainRole[],
) {
  const steps = planSteps(chain, employee.managerId)
  await getDb()
    .insert(schema.approvals)
    .values(steps.map((s) => ({ id: newId("apv_"), subjectType, subjectId, ...s })))
}

/** خطوات مواضيع من نوعٍ واحد، مجمّعةً بالمعرّف. */
export async function stepsBySubject(subjectType: SubjectType, ids: string[]): Promise<Map<string, ApprovalRow[]>> {
  const map = new Map<string, ApprovalRow[]>()
  if (!ids.length) return map
  const rows = await getDb()
    .select()
    .from(schema.approvals)
    .where(and(eq(schema.approvals.subjectType, subjectType), inArray(schema.approvals.subjectId, ids)))
    .orderBy(asc(schema.approvals.step))
  for (const r of rows) map.set(r.subjectId, [...(map.get(r.subjectId) ?? []), r])
  return map
}

/**
 * المدراء الذين لا يقدرون على البتّ: غير نشطين، أو معطّلة عضويتهم، أو لا يملك دورهم صلاحية
 * الاعتماد، أو لم يدخلوا المنصة بعد فلا دور لهم. المدير نفسه يبقى قادراً متى صار مؤهّلاً.
 */
export async function unavailableManagers(ids: (string | null)[]): Promise<Set<string>> {
  const wanted = [...new Set(ids.filter((x): x is string => Boolean(x)))]
  if (!wanted.length) return new Set()
  const db = getDb()
  const people = await db
    .select({ id: schema.employees.id, email: schema.employees.email, status: schema.employees.status })
    .from(schema.employees)
    .where(inArray(schema.employees.id, wanted))
  const members = people.length
    ? await db
        .select({ email: schema.members.email, role: schema.members.role, isActive: schema.members.isActive })
        .from(schema.members)
        .where(inArray(schema.members.email, [...new Set(people.flatMap((p) => [p.email, p.email.toLowerCase()]))]))
    : []
  const roleOf = new Map(members.map((m) => [(m.email ?? "").toLowerCase(), m]))
  const out = new Set(wanted.filter((id) => !people.some((p) => p.id === id)))
  for (const p of people) {
    const m = roleOf.get(p.email.toLowerCase())
    const role = m?.role
    if (p.status !== "active" || !m || m.isActive !== 1 || !isRole(role) || !can(role, "team.approve")) out.add(p.id)
  }
  return out
}

/** ما ينتظر هذا المستخدم الآن: الخطوة الحالية من كل موضوع، وله أن يبتّ فيها. */
export async function pendingFor(
  user: CurrentUser,
  subjectEmployees: (type: SubjectType, ids: string[]) => Promise<Map<string, string>>,
): Promise<ApprovalRow[]> {
  const db = getDb()
  const hr = user.role === "hr" || user.role === "admin"
  const mine = and(eq(schema.approvals.approverRole, "manager"), eq(schema.approvals.approverId, user.employee.id))
  // الموارد البشرية ترى خطوات المدير أيضاً لتتولّى ما تعذّر على صاحبه
  const candidates = await db
    .select()
    .from(schema.approvals)
    .where(and(eq(schema.approvals.decision, "pending"), hr ? undefined : mine))

  const out: ApprovalRow[] = []
  for (const type of ["leave", "request", "attendance_correction"] as const) {
    const ids = [...new Set(candidates.filter((c) => c.subjectType === type).map((c) => c.subjectId))]
    const [steps, owners] = await Promise.all([stepsBySubject(type, ids), subjectEmployees(type, ids)])
    const current = ids.map((id) => ({ id, cur: currentStep(steps.get(id) ?? []) }))
    const unavailable = hr ? await unavailableManagers(current.map((c) => (c.cur?.approverRole === "manager" ? c.cur.approverId : null))) : new Set<string>()
    for (const { id, cur } of current) {
      const employeeId = owners.get(id)
      if (!cur || !employeeId) continue
      const stalled = cur.approverRole === "manager" && (!cur.approverId || unavailable.has(cur.approverId))
      if (canAct(cur, { employeeId: user.employee.id, role: user.role }, employeeId, stalled)) out.push(cur)
    }
  }
  return out.sort((a, b) => a.createdAt - b.createdAt)
}

/** يغلق الخطوات المعلّقة لموضوعٍ أُلغي أو رُفض. */
export async function skipPending(subjectType: SubjectType, subjectId: string) {
  await getDb()
    .update(schema.approvals)
    .set({ decision: "skipped" })
    .where(
      and(
        eq(schema.approvals.subjectType, subjectType),
        eq(schema.approvals.subjectId, subjectId),
        eq(schema.approvals.decision, "pending"),
      ),
    )
}
