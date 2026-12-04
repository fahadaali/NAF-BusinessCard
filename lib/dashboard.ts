import "server-only"
import { and, asc, count, desc, eq, inArray, isNotNull, lte } from "drizzle-orm"

import { getDb, schema } from "@/lib/db"
import { addDays } from "@/lib/leave"
import { T } from "@/lib/terms"

// استعلامات لوحة التحكم. كل قسمٍ يُطلب بقدر صلاحية صاحبه، والصفحة تقرّر ما تعرض.

export const EXPIRY_WINDOW = 60

export type ExpiryKind = "id" | "passport" | "contract" | "document"

export interface ExpiryRow {
  employeeId: string
  employeeName: string
  kind: ExpiryKind
  title?: string
  date: string
}

/** وثائق الموظفين النشطين المنتهية أو التي تنتهي خلال النافذة، الأقرب أولاً. */
export async function expiringDocuments(today: string, limit = 8): Promise<{ rows: ExpiryRow[]; total: number }> {
  const db = getDb()
  const until = addDays(today, EXPIRY_WINDOW)
  const active = eq(schema.employees.status, "active")
  const [people, docs] = await Promise.all([
    db
      .select({
        id: schema.employees.id,
        nameAr: schema.employees.nameAr,
        idExpiry: schema.employees.idExpiry,
        passportExpiry: schema.employees.passportExpiry,
        contractEnd: schema.employees.contractEnd,
      })
      .from(schema.employees)
      .where(active),
    db
      .select({
        employeeId: schema.employeeDocuments.employeeId,
        title: schema.employeeDocuments.title,
        expiresOn: schema.employeeDocuments.expiresOn,
        employeeName: schema.employees.nameAr,
      })
      .from(schema.employeeDocuments)
      .innerJoin(schema.employees, eq(schema.employees.id, schema.employeeDocuments.employeeId))
      .where(and(active, isNotNull(schema.employeeDocuments.expiresOn), lte(schema.employeeDocuments.expiresOn, until))),
  ])

  const rows: ExpiryRow[] = []
  for (const p of people) {
    const fields: [ExpiryKind, string | null][] = [
      ["id", p.idExpiry],
      ["passport", p.passportExpiry],
      ["contract", p.contractEnd],
    ]
    for (const [kind, date] of fields) {
      if (date && date <= until) rows.push({ employeeId: p.id, employeeName: p.nameAr, kind, date })
    }
  }
  for (const d of docs) {
    rows.push({ employeeId: d.employeeId, employeeName: d.employeeName, kind: "document", title: d.title, date: d.expiresOn as string })
  }
  rows.sort((a, b) => a.date.localeCompare(b.date))
  return { rows: rows.slice(0, limit), total: rows.length }
}

export interface MyPending {
  id: string
  title: string
  href: string
  createdAt: number
}

/** طلبات الموظف التي لم يُبتّ فيها: إجازات وطلبات وتصحيحات حضور. */
export async function myPending(employeeId: string): Promise<MyPending[]> {
  const db = getDb()
  const [leaves, requests, corrections] = await Promise.all([
    db
      .select({ id: schema.leaveRequests.id, title: schema.leaveTypes.nameAr, createdAt: schema.leaveRequests.createdAt })
      .from(schema.leaveRequests)
      .innerJoin(schema.leaveTypes, eq(schema.leaveTypes.id, schema.leaveRequests.leaveTypeId))
      .where(and(eq(schema.leaveRequests.employeeId, employeeId), eq(schema.leaveRequests.status, "pending"))),
    db
      .select({ id: schema.requests.id, title: schema.requestTypes.nameAr, createdAt: schema.requests.createdAt })
      .from(schema.requests)
      .innerJoin(schema.requestTypes, eq(schema.requestTypes.id, schema.requests.requestTypeId))
      .where(and(eq(schema.requests.employeeId, employeeId), eq(schema.requests.status, "pending"))),
    db
      .select({ id: schema.attendanceCorrections.id, createdAt: schema.attendanceCorrections.createdAt })
      .from(schema.attendanceCorrections)
      .where(and(eq(schema.attendanceCorrections.employeeId, employeeId), eq(schema.attendanceCorrections.status, "pending"))),
  ])
  return [
    ...leaves.map((l) => ({ ...l, href: "/leaves" })),
    ...requests.map((r) => ({ ...r, href: "/requests" })),
    ...corrections.map((c) => ({ ...c, title: T.attendance.correction.subject, href: "/attendance" })),
  ].sort((a, b) => b.createdAt - a.createdAt)
}

/** عدد ما لم يُبتّ فيه في المنصة كلها. */
export async function orgPendingCount(): Promise<number> {
  const db = getDb()
  const [[l], [r], [c]] = await Promise.all([
    db.select({ n: count() }).from(schema.leaveRequests).where(eq(schema.leaveRequests.status, "pending")),
    db.select({ n: count() }).from(schema.requests).where(eq(schema.requests.status, "pending")),
    db.select({ n: count() }).from(schema.attendanceCorrections).where(eq(schema.attendanceCorrections.status, "pending")),
  ])
  return (l?.n ?? 0) + (r?.n ?? 0) + (c?.n ?? 0)
}

export async function lastPayslip(employeeId: string) {
  const [row] = await getDb()
    .select({ month: schema.payrollRuns.month, net: schema.payrollItems.net })
    .from(schema.payrollItems)
    .innerJoin(schema.payrollRuns, eq(schema.payrollRuns.id, schema.payrollItems.runId))
    .where(and(eq(schema.payrollItems.employeeId, employeeId), eq(schema.payrollRuns.status, "closed")))
    .orderBy(desc(schema.payrollRuns.month))
    .limit(1)
  return row ?? null
}

export async function payrollRunOf(month: string) {
  return (await getDb().query.payrollRuns.findFirst({ where: eq(schema.payrollRuns.month, month) })) ?? null
}

export async function recentAudit(limit = 5) {
  const db = getDb()
  const rows = await db.select().from(schema.auditLog).orderBy(desc(schema.auditLog.createdAt)).limit(limit)
  const actorIds = [...new Set(rows.map((r) => r.actorId).filter((x): x is string => Boolean(x)))]
  const members = actorIds.length
    ? await db
        .select({ id: schema.members.userId, name: schema.members.displayName })
        .from(schema.members)
        .where(inArray(schema.members.userId, actorIds))
        .orderBy(asc(schema.members.displayName))
    : []
  const names = new Map(members.map((m) => [m.id, m.name]))
  return rows.map((r) => ({ ...r, actorName: (r.actorId && names.get(r.actorId)) || null }))
}
