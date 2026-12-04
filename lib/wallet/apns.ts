// إشعار Apple Wallet بأن البطاقة تغيّرت: دفعة فارغة إلى APNs بموضوع Pass Type ID،
// فيطلب الجهاز البطاقة المحدّثة من خدمة PassKit.
//
// خطر معروف: APNs يشترط HTTP/2، وfetch في Workers قد يصل بـ HTTP/1.1 فيُرفض.
// لذلك APNS_RELAY_URL: وسيطٌ صغير يستقبل {topic, tokens} ويرسلها بـ HTTP/2.
// الاستيراد نسبيّ: تُحزم مع worker.ts خارج Next.

import type { ApnsConfig } from "./config"
import { signJwt } from "./jwt"

let cached: { jwt: string; at: number } | null = null

/** رمز APNs صالح ساعة، ويُجدَّد قبلها بعشر دقائق كما توصي Apple. */
export async function apnsJwt(cfg: ApnsConfig, now = Math.floor(Date.now() / 1000)): Promise<string> {
  if (cached && now - cached.at < 3000) return cached.jwt
  const jwt = await signJwt("ES256", cfg.keyPem, { iss: cfg.teamId, iat: now }, { kid: cfg.keyId })
  cached = { jwt, at: now }
  return jwt
}

export interface PushResult {
  sent: number
  /** رموز أجهزة ألغت التسجيل — تُحذف */
  gone: string[]
  failed: number
}

export async function pushPassUpdate(cfg: ApnsConfig, tokens: string[]): Promise<PushResult> {
  const out: PushResult = { sent: 0, gone: [], failed: 0 }
  if (!tokens.length) return out

  if (cfg.relayUrl) {
    const res = await fetch(cfg.relayUrl, {
      method: "POST",
      headers: { "content-type": "application/json", ...(cfg.relayToken ? { authorization: `Bearer ${cfg.relayToken}` } : {}) },
      body: JSON.stringify({ topic: cfg.topic, tokens }),
    })
    if (!res.ok) return { ...out, failed: tokens.length }
    const r = (await res.json().catch(() => ({}))) as Partial<PushResult>
    return { sent: r.sent ?? tokens.length, gone: r.gone ?? [], failed: r.failed ?? 0 }
  }

  const jwt = await apnsJwt(cfg)
  for (const token of tokens) {
    try {
      const res = await fetch(`https://${cfg.host}/3/device/${token}`, {
        method: "POST",
        headers: { authorization: `bearer ${jwt}`, "apns-topic": cfg.topic, "apns-priority": "5" },
        body: "{}",
      })
      if (res.ok) out.sent++
      else if (res.status === 410) out.gone.push(token)
      else {
        out.failed++
        console.warn("apns", res.status, await res.text().catch(() => ""))
      }
    } catch (e) {
      out.failed++
      console.warn("apns fetch failed — set APNS_RELAY_URL if Workers cannot reach APNs over HTTP/2", String(e))
    }
  }
  return out
}
