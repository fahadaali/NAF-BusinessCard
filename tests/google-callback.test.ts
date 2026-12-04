import { describe, expect, it } from "vitest"

import { PROTOCOL, SENDER_ID, derToRaw, fromBase64, signedBytes, verifyCallback } from "../lib/wallet/google-callback"

const ISSUER = "3388000000012345678"
const NOW = Date.UTC(2026, 11, 4)
const ALG = { name: "ECDSA", namedCurve: "P-256" } as const

const b64 = (u: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(u as ArrayBuffer)))

/** r||s إلى DER كما توقّع Google. */
function rawToDer(raw: Uint8Array): Uint8Array {
  const int = (v: Uint8Array) => {
    let i = 0
    while (i < v.length - 1 && v[i] === 0) i++
    let x = v.subarray(i)
    if (x[0] & 0x80) x = Uint8Array.from([0, ...x])
    return [0x02, x.length, ...x]
  }
  const body = [...int(raw.subarray(0, 32)), ...int(raw.subarray(32))]
  return Uint8Array.from([0x30, body.length, ...body])
}

async function sign(key: CryptoKey, data: Uint8Array) {
  const raw = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, data as Uint8Array<ArrayBuffer>))
  return b64(rawToDer(raw))
}

async function fixture(opts: { recipient?: string; keyExp?: number; msgExp?: number; eventType?: string; unpadded?: boolean } = {}) {
  const root = await crypto.subtle.generateKey(ALG, true, ["sign", "verify"])
  const mid = await crypto.subtle.generateKey(ALG, true, ["sign", "verify"])
  const midSpki = b64(await crypto.subtle.exportKey("spki", mid.publicKey))
  const signedKey = JSON.stringify({ keyValue: opts.unpadded ? midSpki.replace(/=+$/, "") : midSpki, keyExpiration: String(opts.keyExp ?? NOW + 86_400_000) })
  const signedMessage = JSON.stringify({
    classId: `${ISSUER}.naf_business_card`,
    objectId: `${ISSUER}.gabc`,
    expTimeMillis: opts.msgExp ?? NOW + 60_000,
    eventType: opts.eventType ?? "save",
    nonce: "n-1",
  })
  const body = {
    protocolVersion: PROTOCOL,
    intermediateSigningKey: { signedKey, signatures: [await sign(root.privateKey, signedBytes(SENDER_ID, PROTOCOL, signedKey))] },
    signature: await sign(mid.privateKey, signedBytes(SENDER_ID, opts.recipient ?? ISSUER, PROTOCOL, signedMessage)),
    signedMessage,
  }
  const keys = [{ keyValue: b64(await crypto.subtle.exportKey("spki", root.publicKey)), protocolVersion: PROTOCOL, keyExpiration: String(NOW + 86_400_000) }]
  return { body, keys }
}

describe("التحقق من إشعار Google Wallet", () => {
  it("يقبل رسالة صحيحة ويعيد محتواها", async () => {
    const { body, keys } = await fixture({ unpadded: true })
    const r = await verifyCallback(body, ISSUER, keys, NOW)
    expect(r).toEqual({ ok: true, message: expect.objectContaining({ eventType: "save", objectId: `${ISSUER}.gabc`, nonce: "n-1" }) })
  })
  it("يرفض رسالة معدّلة بعد توقيعها", async () => {
    const { body, keys } = await fixture()
    const tampered = { ...body, signedMessage: body.signedMessage.replace("save", "del") }
    expect(await verifyCallback(tampered, ISSUER, keys, NOW)).toEqual({ ok: false, error: "messageSignature" })
  })
  it("يرفض رسالة لمُصدِرٍ آخر", async () => {
    const { body, keys } = await fixture({ recipient: "999" })
    expect(await verifyCallback(body, ISSUER, keys, NOW)).toEqual({ ok: false, error: "messageSignature" })
  })
  it("يرفض مفتاحاً وسيطاً لم يوقّعه مفتاح جذري معروف", async () => {
    const { body } = await fixture()
    const { keys: other } = await fixture()
    expect(await verifyCallback(body, ISSUER, other, NOW)).toEqual({ ok: false, error: "intermediateSignature" })
  })
  it("يرفض المفتاح الوسيط والرسالة بعد انتهائهما", async () => {
    const a = await fixture({ keyExp: NOW - 1 })
    expect(await verifyCallback(a.body, ISSUER, a.keys, NOW)).toEqual({ ok: false, error: "intermediateExpired" })
    const b = await fixture({ msgExp: NOW - 1 })
    expect(await verifyCallback(b.body, ISSUER, b.keys, NOW)).toEqual({ ok: false, error: "messageExpired" })
  })
  it("يرفض البنية الناقصة والبروتوكول الآخر والحدث المجهول", async () => {
    const { body, keys } = await fixture({ eventType: "update" })
    expect(await verifyCallback(null, ISSUER, keys, NOW)).toEqual({ ok: false, error: "malformed" })
    expect(await verifyCallback({ ...body, protocolVersion: "ECv2" }, ISSUER, keys, NOW)).toEqual({ ok: false, error: "protocol" })
    expect(await verifyCallback(body, ISSUER, keys, NOW)).toEqual({ ok: false, error: "eventType" })
  })
})

describe("الترميز", () => {
  it("طول الحقول little-endian", () => {
    expect([...signedBytes("ab")]).toEqual([2, 0, 0, 0, 97, 98])
  })
  it("base64 بلا حشو وbase64url", () => {
    expect([...fromBase64("_w")]).toEqual([255])
  })
  it("DER إلى r||s مع إسقاط صفر الإشارة", () => {
    const r = new Uint8Array(32).fill(0x81)
    const s = new Uint8Array(32).fill(0x01)
    const raw = derToRaw(rawToDer(Uint8Array.from([...r, ...s])))
    expect(raw && [...raw]).toEqual([...r, ...s])
  })
})
