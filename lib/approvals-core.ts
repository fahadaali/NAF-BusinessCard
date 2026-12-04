// قواعد مسار الاعتماد: دوال صافية تُختبر في tests/approvals.test.ts.
// lib/approvals.ts يحفظها في قاعدة البيانات.
import type { Role } from "@/lib/auth/roles"

export type ChainRole = "manager" | "hr"
export type Decision = "pending" | "approved" | "rejected" | "skipped"

export const CHAINS: Record<string, ChainRole[]> = {
  manager_hr: ["manager", "hr"],
  hr: ["hr"],
  manager: ["manager"],
}

export interface PlannedStep {
  step: number
  approverRole: ChainRole
  approverId: string | null
  decision: Decision
}

export function parseChain(json: string | null | undefined): ChainRole[] {
  try {
    const value = JSON.parse(json ?? "")
    if (Array.isArray(value)) {
      const roles = value.filter((r): r is ChainRole => r === "manager" || r === "hr")
      if (roles.length) return roles
    }
  } catch {
    // مسارٌ تالف يعود إلى الافتراضي — لا يمرّ طلبٌ بلا معتمِد
  }
  return CHAINS.manager_hr
}

/**
 * خطوات المسار لموظف. خطوة المدير تُتخطّى إن لم يكن له مدير مباشر.
 * وإن لم تبقَ خطوة يبتّ فيها إنسان أُضيفت الموارد البشرية — لا يُعتمد طلبٌ وحده.
 */
export function planSteps(chain: ChainRole[], managerId: string | null): PlannedStep[] {
  const steps: PlannedStep[] = chain.map((role, i) => ({
    step: i + 1,
    approverRole: role,
    approverId: role === "manager" ? managerId : null,
    decision: role === "manager" && !managerId ? "skipped" : "pending",
  }))
  if (!steps.some((s) => s.decision === "pending")) {
    steps.push({ step: steps.length + 1, approverRole: "hr", approverId: null, decision: "pending" })
  }
  return steps
}

/** الخطوة التي ينتظرها الطلب الآن: أدنى خطوة قيد المراجعة. */
export function currentStep<S extends { step: number; decision: string }>(steps: readonly S[]): S | null {
  if (steps.some((s) => s.decision === "rejected")) return null
  return [...steps].filter((s) => s.decision === "pending").sort((a, b) => a.step - b.step)[0] ?? null
}

export function outcome(steps: ReadonlyArray<{ decision: string }>): "pending" | "approved" | "rejected" {
  if (steps.some((s) => s.decision === "rejected")) return "rejected"
  if (steps.some((s) => s.decision === "pending")) return "pending"
  return "approved"
}

export interface Actor {
  employeeId: string
  role: Role
}

/**
 * هل يبتّ هذا المستخدم في هذه الخطوة؟ لا يعتمد أحدٌ طلبه.
 * خطوة المدير لمديره المباشر وحده، وخطوة الموارد البشرية للموارد البشرية والمسؤول.
 * فإن تعذّر على المدير البتّ — عُطّل أو لا يملك صلاحية الاعتماد — تولّتها الموارد البشرية
 * حتى لا يبقى الطلب معلّقاً بلا من يبتّ فيه.
 */
export function canAct(
  step: { approverRole: string; approverId: string | null },
  actor: Actor,
  subjectEmployeeId: string,
  managerUnavailable = false,
): boolean {
  if (actor.employeeId === subjectEmployeeId) return false
  const hr = actor.role === "hr" || actor.role === "admin"
  if (step.approverRole === "manager") return step.approverId === actor.employeeId || (managerUnavailable && hr)
  if (step.approverRole === "hr") return actor.role === "hr" || actor.role === "admin"
  return false
}
