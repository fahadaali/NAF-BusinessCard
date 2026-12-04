import { getDb, getEnv } from "@/lib/db"
import type { WalletEnv } from "@/lib/wallet/config"
import { applyGoogleCallback } from "@/lib/wallet/google-events"

/**
 * إشعار Google Wallet بحفظ البطاقة أو حذفها (callbackOptions.url في الفئة).
 * عامٌّ بلا جلسة: الثقة من توقيع Google لا من الطالب — lib/wallet/google-callback.ts.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  try {
    const r = await applyGoogleCallback(getDb(), getEnv() as CloudflareEnv & WalletEnv, body)
    if (r.outcome === "rejected") console.warn("google.callback rejected", r.reason)
    return new Response(null, { status: r.status })
  } catch (e) {
    // تعذّر جلب مفاتيح Google: 503 فتعيد Google المحاولة إن شاءت
    console.warn("google.callback failed", String(e))
    return new Response(null, { status: 503 })
  }
}
