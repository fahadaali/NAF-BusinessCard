import { generateKeyPairSync } from "node:crypto"
import { afterEach, describe, expect, it, vi } from "vitest"

import { pushPassUpdate } from "../lib/wallet/apns"

const keyPem = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ type: "pkcs8", format: "pem" }).toString()
const cfg = { teamId: "T", keyId: "K", keyPem, topic: "pass.x", host: "api.push.apple.com" }

afterEach(() => vi.unstubAllGlobals())

describe("APNs", () => {
  it("يرسل دفعة فارغة بموضوع البطاقة، ويجمع الأجهزة الملغاة", async () => {
    const calls: { url: string; init: RequestInit }[] = []
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      calls.push({ url, init })
      return new Response(null, { status: url.endsWith("/gone") ? 410 : 200 })
    })
    const r = await pushPassUpdate(cfg, ["ok", "gone"])
    expect(r).toEqual({ sent: 1, gone: ["gone"], failed: 0 })
    expect(calls[0].url).toBe("https://api.push.apple.com/3/device/ok")
    const h = calls[0].init.headers as Record<string, string>
    expect(h["apns-topic"]).toBe("pass.x")
    expect(h.authorization).toMatch(/^bearer [\w-]+\.[\w-]+\.[\w-]+$/)
    expect(calls[0].init.body).toBe("{}")
  })

  it("عبر الوسيط إن وُجد", async () => {
    let body = ""
    vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
      body = String(init.body)
      return Response.json({ sent: 2, gone: [], failed: 0 })
    })
    const r = await pushPassUpdate({ ...cfg, relayUrl: "https://relay", relayToken: "s" }, ["a", "b"])
    expect(r.sent).toBe(2)
    expect(JSON.parse(body)).toEqual({ topic: "pass.x", tokens: ["a", "b"] })
  })
})
