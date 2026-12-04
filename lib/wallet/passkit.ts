// خدمة PassKit Web Service التي يكلّمها جهاز iPhone بعد إضافة البطاقة:
// تسجيل الجهاز وإلغاؤه، وسؤاله عمّا تغيّر، وجلب البطاقة المحدّثة.
// https://developer.apple.com/documentation/walletpasses/adding-a-web-service-to-update-passes
// المصادقة برأس «ApplePass ‹الرمز›» المخزّن مع البطاقة، لا بجلسة المنصة.
// الاستيراد نسبيّ: لا يعتمد على Next.

import { and, eq, gt, inArray } from "drizzle-orm"

import * as schema from "../db/schema"
import { newId } from "../ids"
import type { WalletEnv } from "./config"
import { appleConfig } from "./config"
import { applePass, type Db } from "./sync"

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
const empty = (status: number) => new Response(null, { status })

async function authorized(db: Db, serial: string, header: string | null) {
  const token = header?.match(/^ApplePass\s+(.+)$/)?.[1]
  if (!token) return null
  const pass = await db.query.passes.findFirst({ where: and(eq(schema.passes.serial, serial), eq(schema.passes.platform, "apple")) })
  return pass && pass.authToken === token ? pass : null
}

/** segments: ما بعد ‎/api/wallet/apple/v1/‎ مقسوماً. */
export async function handlePassKit(db: Db, env: WalletEnv, request: Request, segments: string[]): Promise<Response> {
  const cfg = appleConfig(env)
  if (!cfg) return empty(404)
  const method = request.method
  const [head, a, b, c, d] = segments

  if (head === "log" && method === "POST") {
    const body = (await request.json().catch(() => ({}))) as { logs?: string[] }
    for (const line of body.logs ?? []) console.warn("passkit", line)
    return empty(200)
  }

  // devices/{device}/registrations/{passType}[/{serial}]
  if (head === "devices" && b === "registrations") {
    const device = a
    const passType = c
    if (!device || passType !== cfg.passTypeId) return empty(404)

    if (d === undefined && method === "GET") {
      const since = Number(new URL(request.url).searchParams.get("passesUpdatedSince") ?? "0") || 0
      const regs = await db
        .select({ serial: schema.appleRegistrations.serial })
        .from(schema.appleRegistrations)
        .where(eq(schema.appleRegistrations.deviceId, device))
      if (!regs.length) return empty(204)
      const changed = await db
        .select({ serial: schema.passes.serial, updatedAt: schema.passes.updatedAt })
        .from(schema.passes)
        .where(and(inArray(schema.passes.serial, regs.map((r) => r.serial)), gt(schema.passes.updatedAt, since)))
      if (!changed.length) return empty(204)
      return json({ serialNumbers: changed.map((p) => p.serial), lastUpdated: String(Math.max(...changed.map((p) => p.updatedAt))) })
    }

    if (d !== undefined) {
      const pass = await authorized(db, d, request.headers.get("authorization"))
      if (!pass) return empty(401)
      const where = and(eq(schema.appleRegistrations.deviceId, device), eq(schema.appleRegistrations.serial, d))

      if (method === "POST") {
        const body = (await request.json().catch(() => ({}))) as { pushToken?: string }
        if (!body.pushToken) return empty(400)
        const exists = await db.query.appleRegistrations.findFirst({ where })
        if (exists) {
          await db.update(schema.appleRegistrations).set({ pushToken: body.pushToken }).where(where)
          return empty(200)
        }
        await db.insert(schema.appleRegistrations).values({ deviceId: device, serial: d, pushToken: body.pushToken })
        // إضافة إلى المحفظة: أول تسجيلٍ لهذا الجهاز
        await db.insert(schema.scanEvents).values({ id: newId("scn_"), employeeId: pass.employeeId, kind: "wallet_add", country: null })
        if (!pass.addedAt) await db.update(schema.passes).set({ addedAt: Math.floor(Date.now() / 1000) }).where(eq(schema.passes.serial, d))
        return empty(201)
      }
      if (method === "DELETE") {
        await db.delete(schema.appleRegistrations).where(where)
        return empty(200)
      }
    }
    return empty(405)
  }

  // passes/{passType}/{serial}
  if (head === "passes" && method === "GET") {
    if (a !== cfg.passTypeId || !b) return empty(404)
    if (!(await authorized(db, b, request.headers.get("authorization")))) return empty(401)
    const built = await applePass(db, env, b)
    if (!built) return empty(404)
    const modified = new Date(built.updatedAt * 1000)
    const since = request.headers.get("if-modified-since")
    if (since && new Date(since).getTime() >= modified.setMilliseconds(0)) return empty(304)
    return new Response(new Uint8Array(built.bytes), {
      headers: {
        "content-type": "application/vnd.apple.pkpass",
        "last-modified": new Date(built.updatedAt * 1000).toUTCString(),
        "cache-control": "no-store",
      },
    })
  }

  return empty(404)
}
