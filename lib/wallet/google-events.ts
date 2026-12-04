// يطبّق إشعار Google Wallet بعد التحقق منه: الحفظ يُعدّ «إضافة إلى المحفظة»
// مثل أول تسجيل جهاز Apple، والحذف يُسجَّل ولا يمحو تاريخ أول إضافة.
// الاستيراد نسبيّ: تُحزم مع worker.ts خارج Next.
import { eq } from "drizzle-orm"
import type { DrizzleD1Database } from "drizzle-orm/d1"

import * as schema from "../db/schema"
import { newId } from "../ids"
import { classIdOf } from "./google"
import { googleConfig, type WalletEnv } from "./config"
import { rootKeys, verifyCallback } from "./google-callback"

type Db = DrizzleD1Database<typeof schema>

export type CallbackOutcome = "counted" | "removed" | "duplicate" | "unknown" | "notConfigured" | "rejected"

export async function applyGoogleCallback(
  db: Db,
  env: WalletEnv,
  body: unknown,
  fetcher: typeof fetch = fetch,
  now = Date.now(),
): Promise<{ status: number; outcome: CallbackOutcome; reason?: string }> {
  const cfg = googleConfig(env)
  if (!cfg) return { status: 404, outcome: "notConfigured" }

  const verified = await verifyCallback(body, cfg.issuerId, await rootKeys(fetcher, now), now)
  if (!verified.ok) return { status: 400, outcome: "rejected", reason: verified.error }
  const m = verified.message
  if (m.classId !== classIdOf(cfg)) return { status: 200, outcome: "unknown" }

  // objectIdOf: ‹المُصدِر›.‹الرقم› — أرقام البطاقات حروفٌ وأرقام فلا يغيّرها الاستبدال
  const prefix = `${cfg.issuerId}.`
  const serial = m.objectId.startsWith(prefix) ? m.objectId.slice(prefix.length) : ""
  const pass = serial ? await db.query.passes.findFirst({ where: eq(schema.passes.serial, serial) }) : undefined
  if (!pass || pass.platform !== "google") return { status: 200, outcome: "unknown" }

  const fresh = await db
    .insert(schema.googleCallbacks)
    .values({ nonce: m.nonce, serial, eventType: m.eventType })
    .onConflictDoNothing()
    .returning({ nonce: schema.googleCallbacks.nonce })
  if (!fresh.length) return { status: 200, outcome: "duplicate" }

  if (m.eventType === "del") return { status: 200, outcome: "removed" }
  await db.insert(schema.scanEvents).values({ id: newId("scn_"), employeeId: pass.employeeId, kind: "wallet_add", country: null })
  if (!pass.addedAt) await db.update(schema.passes).set({ addedAt: Math.floor(now / 1000) }).where(eq(schema.passes.serial, serial))
  return { status: 200, outcome: "counted" }
}
