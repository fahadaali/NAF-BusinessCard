"use server"

import { revalidatePath } from "next/cache"
import { and, eq } from "drizzle-orm"

import { audit } from "@/lib/audit"
import { assertPermission } from "@/lib/auth/session"
import { getDb, schema } from "@/lib/db"
import { nowEpoch } from "@/lib/ids"
import { canAct, currentStep, outcome } from "@/lib/approvals-core"
import { skipPending, stepsBySubject, unavailableManagers, type SubjectType } from "@/lib/approvals"
import { finalize, subjectEmployees } from "@/lib/approval-subjects"
import { payrollFrozen } from "@/lib/payroll-server"
import { done, fail, str, type FormState } from "@/lib/forms"
import { T } from "@/lib/terms"

/** قرار المعتمِد في الخطوة الحالية. الزرّ المضغوط يحمل القرار. */
export async function decide(approvalId: string, _: FormState, formData: FormData): Promise<FormState> {
  const user = await assertPermission("team.approve")
  const decision = str(formData, "decision")
  if (decision !== "approved" && decision !== "rejected") return fail(T.errors.required)
  const note = str(formData, "note") || null

  const db = getDb()
  const row = await db.query.approvals.findFirst({ where: eq(schema.approvals.id, approvalId) })
  if (!row) return fail(T.approvals.alreadyDecided)
  const type = row.subjectType as SubjectType

  const steps = (await stepsBySubject(type, [row.subjectId])).get(row.subjectId) ?? []
  const cur = currentStep(steps)
  if (!cur || cur.id !== approvalId) return fail(T.approvals.alreadyDecided)

  if (type === "attendance_correction" && decision === "approved") {
    const c = await db.query.attendanceCorrections.findFirst({ where: eq(schema.attendanceCorrections.id, row.subjectId) })
    if (c && (await payrollFrozen(c.date.slice(0, 7)))) return fail(T.attendance.correction.payrollClosed)
  }

  const owner = (await subjectEmployees(type, [row.subjectId])).get(row.subjectId)
  const stalled =
    cur.approverRole === "manager" && (!cur.approverId || (await unavailableManagers([cur.approverId])).has(cur.approverId))
  if (!owner || !canAct(cur, { employeeId: user.employee.id, role: user.role }, owner, stalled)) {
    return fail(T.approvals.notYours)
  }

  // الشرط decision = pending يمنع قرارين على خطوة واحدة من نافذتين
  const updated = await db
    .update(schema.approvals)
    .set({ decision, decidedBy: user.employee.id, note, decidedAt: nowEpoch() })
    .where(and(eq(schema.approvals.id, approvalId), eq(schema.approvals.decision, "pending")))
    .returning({ id: schema.approvals.id })
  if (!updated.length) return fail(T.approvals.alreadyDecided)

  if (decision === "rejected") {
    await skipPending(type, row.subjectId)
    await finalize(type, row.subjectId, "rejected", user.employee.id)
  } else {
    const after = steps.map((s) => (s.id === approvalId ? { ...s, decision } : s))
    if (outcome(after) === "approved") await finalize(type, row.subjectId, "approved", user.employee.id)
  }

  await audit({
    actorId: user.userId,
    action: `approval.${decision}`,
    entity: type,
    entityId: row.subjectId,
    after: { step: row.step, role: row.approverRole, note },
  })
  revalidatePath("/approvals")
  revalidatePath("/")
  revalidatePath(type === "leave" ? "/leaves" : type === "request" ? "/requests" : "/attendance")
  return done(decision === "approved" ? T.approvals.approved : T.approvals.rejected)
}
