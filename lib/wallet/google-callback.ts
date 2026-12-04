// إشعارات Google Wallet بالحفظ والحذف (callbackOptions في الفئة).
//
// Google ترسل رسالةً موقّعة ببروتوكول ECv2SigningOnly: مفتاحٌ وسيط موقَّع بأحد
// مفاتيح Google الجذرية، والرسالة موقَّعة بالمفتاح الوسيط. التحقق هنا بـ WebCrypto
// على صيغة Tink (PaymentMethodTokenRecipient) التي تعتمدها أمثلة Google:
//   المُرسِل "GooglePayPasses"، والمستلم معرّف المُصدِر، وكل حقلٍ في النص الموقَّع
//   مسبوقٌ بطوله في 4 بايتات little-endian، والتوقيع ECDSA P-256 SHA-256 بترميز DER.
// التسليم «بأفضل جهد» وقد يتكرر، فالمعرّف nonce يمنع العدّ مرتين.
// الاستيراد نسبيّ: تُحزم مع worker.ts خارج Next.

export const ROOT_KEYS_URL = "https://pay.google.com/gp/m/issuer/keys"
export const SENDER_ID = "GooglePayPasses"
export const PROTOCOL = "ECv2SigningOnly"

export interface CallbackEnvelope {
  signature: string
  intermediateSigningKey: { signedKey: string; signatures: string[] }
  protocolVersion: string
  signedMessage: string
}

export interface CallbackMessage {
  classId: string
  objectId: string
  expTimeMillis: number
  eventType: "save" | "del"
  nonce: string
}

interface RootKey {
  keyValue: string
  protocolVersion: string
  keyExpiration?: string
}

export type VerifyError =
  | "malformed"
  | "protocol"
  | "noRootKey"
  | "intermediateSignature"
  | "intermediateExpired"
  | "messageSignature"
  | "messageExpired"
  | "eventType"

const enc = new TextEncoder()

/** base64 أو base64url، بحشوٍ أو بلا حشو. */
export function fromBase64(s: string): Uint8Array<ArrayBuffer> {
  const std = s.replace(/-/g, "+").replace(/_/g, "/").replace(/\s/g, "")
  const padded = std + "=".repeat((4 - (std.length % 4)) % 4)
  const bin = atob(padded)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/** الحقول بالترتيب، كلٌّ مسبوقٌ بطوله في 4 بايتات little-endian. */
export function signedBytes(...parts: string[]): Uint8Array<ArrayBuffer> {
  const chunks = parts.map((p) => enc.encode(p))
  const out = new Uint8Array(chunks.reduce((a, c) => a + 4 + c.length, 0))
  const view = new DataView(out.buffer)
  let at = 0
  for (const c of chunks) {
    view.setUint32(at, c.length, true)
    out.set(c, at + 4)
    at += 4 + c.length
  }
  return out
}

/** توقيع DER ‏(SEQUENCE من عددين) إلى r||s بطول 64 كما تطلبه WebCrypto. */
export function derToRaw(der: Uint8Array): Uint8Array<ArrayBuffer> | null {
  let i = 0
  if (der[i++] !== 0x30) return null
  let len = der[i++]
  if (len & 0x80) i += len & 0x7f // طولٌ مطوّل — لا يتجاوز بايتاً في P-256
  const out = new Uint8Array(64)
  for (let k = 0; k < 2; k++) {
    if (der[i++] !== 0x02) return null
    len = der[i++]
    let v = der.subarray(i, i + len)
    i += len
    while (v.length > 32 && v[0] === 0) v = v.subarray(1)
    if (v.length > 32) return null
    out.set(v, k * 32 + (32 - v.length))
  }
  return out
}

async function verify(spkiB64: string, sigB64: string, data: Uint8Array<ArrayBuffer>): Promise<boolean> {
  try {
    const key = await crypto.subtle.importKey("spki", fromBase64(spkiB64), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"])
    const raw = derToRaw(fromBase64(sigB64))
    if (!raw) return false
    return await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, raw, data)
  } catch {
    return false
  }
}

let cache: { keys: RootKey[]; until: number } | null = null

/** مفاتيح Google الجذرية، مخزّنة ساعةً في ذاكرة العامل. */
export async function rootKeys(fetcher: typeof fetch = fetch, now = Date.now()): Promise<RootKey[]> {
  if (cache && cache.until > now) return cache.keys
  const res = await fetcher(ROOT_KEYS_URL)
  if (!res.ok) throw new Error(`google keys ${res.status}`)
  const keys = ((await res.json()) as { keys?: RootKey[] }).keys ?? []
  cache = { keys, until: now + 60 * 60 * 1000 }
  return keys
}

export function clearRootKeyCache() {
  cache = null
}

/** يتحقق من الرسالة ويعيدها، أو يعيد سبب رفضها. */
export async function verifyCallback(
  body: unknown,
  issuerId: string,
  keys: RootKey[],
  now = Date.now(),
): Promise<{ ok: true; message: CallbackMessage } | { ok: false; error: VerifyError }> {
  const e = body as Partial<CallbackEnvelope> | null
  if (
    !e ||
    typeof e.signature !== "string" ||
    typeof e.signedMessage !== "string" ||
    typeof e.intermediateSigningKey?.signedKey !== "string" ||
    !Array.isArray(e.intermediateSigningKey.signatures)
  ) {
    return { ok: false, error: "malformed" }
  }
  if (e.protocolVersion !== PROTOCOL) return { ok: false, error: "protocol" }

  const roots = keys.filter((k) => k.protocolVersion === PROTOCOL && (!k.keyExpiration || Number(k.keyExpiration) > now))
  if (!roots.length) return { ok: false, error: "noRootKey" }

  // ١) المفتاح الوسيط موقَّع بأحد المفاتيح الجذرية
  const { signedKey, signatures } = e.intermediateSigningKey
  const keyData = signedBytes(SENDER_ID, PROTOCOL, signedKey)
  let trusted = false
  for (const sig of signatures) {
    for (const root of roots) {
      if (typeof sig === "string" && (await verify(root.keyValue, sig, keyData))) trusted = true
      if (trusted) break
    }
    if (trusted) break
  }
  if (!trusted) return { ok: false, error: "intermediateSignature" }

  let intermediate: { keyValue?: string; keyExpiration?: string }
  try {
    intermediate = JSON.parse(signedKey)
  } catch {
    return { ok: false, error: "malformed" }
  }
  if (!intermediate.keyValue) return { ok: false, error: "malformed" }
  if (!intermediate.keyExpiration || Number(intermediate.keyExpiration) <= now) return { ok: false, error: "intermediateExpired" }

  // ٢) الرسالة موقَّعة بالمفتاح الوسيط ومرسلةٌ إلينا
  const msgData = signedBytes(SENDER_ID, issuerId, PROTOCOL, e.signedMessage)
  if (!(await verify(intermediate.keyValue, e.signature, msgData))) return { ok: false, error: "messageSignature" }

  let message: CallbackMessage
  try {
    message = JSON.parse(e.signedMessage)
  } catch {
    return { ok: false, error: "malformed" }
  }
  if (!message || typeof message.objectId !== "string" || typeof message.nonce !== "string") return { ok: false, error: "malformed" }
  if (!(Number(message.expTimeMillis) > now)) return { ok: false, error: "messageExpired" }
  if (message.eventType !== "save" && message.eventType !== "del") return { ok: false, error: "eventType" }
  return { ok: true, message }
}
