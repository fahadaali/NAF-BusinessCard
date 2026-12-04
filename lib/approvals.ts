import "server-only"
import { and, asc, eq, inArray, or } from "drizzle-orm"

import type { CurrentUser } from "@/lib/auth/session"
import { getDb, schema } from "@/lib/db"
import { newId } from "@/lib/ids"
import { canAct, currentStep, planSteps, type ChainRole } from "@/lib/approvals-core"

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

/** ما ينتظر هذا المستخدم الآن: الخطوة الحالية من كل موضوع، وله أن يبتّ فيها. */
export async function pendingFor(
  user: CurrentUser,
  subjectEmployees: (type: SubjectType, ids: string[]) => Promise<Map<string, string>>,
): Promise<ApprovalRow[]> {
  const db = getDb()
  const hr = user.role === "hr" || user.role === "admin"
  const mine = and(eq(schema.approvals.approverRole, "manager"), eq(schema.approvals.approverId, user.employee.id))
  const candidates = await db
    .select()
    .from(schema.approvals)
    .where(and(eq(schema.approvals.decision, "pending"), hr ? or(mine, eq(schema.approvals.approverRole, "hr")) : mine))

  const out: ApprovalRow[] = []
  for (const type of ["leave", "request", "attendance_correction"] as const) {
    const ids = [...new Set(candidates.filter((c) => c.subjectType === type).map((c) => c.subjectId))]
    const [steps, owners] = await Promise.all([stepsBySubject(type, ids), subjectEmployees(type, ids)])
    for (const id of ids) {
      const cur = currentStep(steps.get(id) ?? [])
      const employeeId = owners.get(id)
      if (!cur || !employeeId) continue
      if (canAct(cur, { employeeId: user.employee.id, role: user.role }, employeeId)) out.push(cur)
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
