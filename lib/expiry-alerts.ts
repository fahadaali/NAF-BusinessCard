// تنبيه الموارد البشرية بالبريد عند بلوغ الوثائق مراحل انتهائها، عبر Resend.
// يعمل من cron في worker.ts. الاستيراد نسبيّ عن قصد: يُحزم مع worker.ts خارج Next.
//
// الإعداد من أسرار Wrangler ومتغيراته:
//   wrangler secret put RESEND_API_KEY
//   ALERT_FROM = "ناف — الموارد البشرية <hr@‹نطاق موثَّق في Resend›>"
// ما لم يكتملا لا يُرسل شيء ولا تُسجَّل مراحل، فتُرسل حين يكتملان.
import { eq, inArray } from "drizzle-orm"
import type { DrizzleD1Database } from "drizzle-orm/d1"

import * as schema from "./db/schema"
import { can, isRole } from "./auth/roles"
import { EXPIRY_STAGES, addDaysIso, collectExpiring, stageOf, type ExpiryRow, type ExpiryStage } from "./expiry"
import { expiryEmail } from "./expiry-email"
import { newId } from "./ids"

type Db = DrizzleD1Database<typeof schema>

export interface AlertEnv {
  RESEND_API_KEY?: string
  ALERT_FROM?: string
  PUBLIC_ORIGIN?: string
}

export type AlertResult =
  | { sent: number; recipients: number }
  | { skipped: "notConfigured" | "nothingDue" | "noRecipients" }

/** ما بلغ اليوم مرحلةً لم يُنبَّه بها من قبل. */
export function dueAlerts(rows: ExpiryRow[], today: string, sent: ReadonlySet<string>): (ExpiryRow & { stage: ExpiryStage })[] {
  const due: (ExpiryRow & { stage: ExpiryStage })[] = []
  for (const r of rows) {
    const stage = stageOf(today, r.date)
    if (stage === null || sent.has(alertKey(r, stage))) continue
    due.push({ ...r, stage })
  }
  return due
}

export const alertKey = (r: { kind: string; ref: string; date: string }, stage: number) => `${r.kind}|${r.ref}|${r.date}|${stage}`

/** بريد كل من يملك إدارة الموظفين (الموارد البشرية والمشرف) وعضويته نشطة. */
async function recipients(db: Db): Promise<string[]> {
  const rows = await db.select({ email: schema.members.email, role: schema.members.role }).from(schema.members).where(eq(schema.members.isActive, 1))
  const emails = rows.filter((m) => m.email && isRole(m.role) && can(m.role, "employees.manage")).map((m) => (m.email as string).toLowerCase())
  return [...new Set(emails)]
}

export async function sendExpiryAlerts(db: Db, env: AlertEnv, today: string, fetcher: typeof fetch = fetch): Promise<AlertResult> {
  if (!env.RESEND_API_KEY || !env.ALERT_FROM) return { skipped: "notConfigured" }

  const rows = await collectExpiring(db, addDaysIso(today, EXPIRY_STAGES[0]))
  if (rows.length === 0) return { skipped: "nothingDue" }
  const refs = [...new Set(rows.map((r) => r.ref))]
  const previous = await db
    .select()
    .from(schema.expiryAlerts)
    .where(inArray(schema.expiryAlerts.ref, refs))
  const sent = new Set(previous.map((p) => alertKey({ kind: p.kind, ref: p.ref, date: p.expiresOn }, p.stage)))
  const due = dueAlerts(rows, today, sent)
  if (due.length === 0) return { skipped: "nothingDue" }

  const to = await recipients(db)
  if (to.length === 0) return { skipped: "noRecipients" }

  const origin = env.PUBLIC_ORIGIN?.replace(/\/$/, "")
  const mail = expiryEmail({ rows: due, today, origin })
  const res = await fetcher("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.ALERT_FROM, to, subject: mail.subject, html: mail.html, text: mail.text }),
  })
  if (!res.ok) throw new Error(`resend ${res.status}: ${(await res.text()).slice(0, 300)}`)

  // تُسجَّل المراحل بعد نجاح الإرسال وحده، فما فشل يُعاد في التشغيل التالي
  for (let i = 0; i < due.length; i += 10) {
    await db
      .insert(schema.expiryAlerts)
      .values(
        due.slice(i, i + 10).map((r) => ({
          id: newId("xa_"),
          employeeId: r.employeeId,
          kind: r.kind,
          ref: r.ref,
          expiresOn: r.date,
          stage: r.stage,
        })),
      )
      .onConflictDoNothing()
  }
  return { sent: due.length, recipients: to.length }
}
