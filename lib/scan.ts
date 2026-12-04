import "server-only"

import { getEnv } from "@/lib/db"
import { parseScan, SCAN_PROMPT, type ScannedContact } from "@/lib/card"

// نموذج الرؤية قابل للتبديل من متغيّر SCAN_MODEL دون تعديل الكود.
const DEFAULT_MODEL = "@cf/meta/llama-3.2-11b-vision-instruct"

export class ScanUnavailable extends Error {}

function toBase64(bytes: Uint8Array): string {
  let bin = ""
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}

type VisionRun = (model: string, input: { prompt: string; image?: string; max_tokens?: number }) => Promise<{ response?: string }>

/**
 * يقرأ صورة بطاقة ورقية. الصورة تُرسل إلى Workers AI ولا تُحفظ في أي مكان.
 * نموذج Llama 3.2 يشترط قبول ترخيصه مرة لكل حساب: إن رفض الطلب لذلك يُرسل
 * «agree» ثم يُعاد الطلب.
 */
export async function scanImage(bytes: Uint8Array, type: string): Promise<ScannedContact | null> {
  const env = getEnv() as CloudflareEnv & { SCAN_MODEL?: string }
  if (!env.AI) throw new ScanUnavailable()
  const model = env.SCAN_MODEL || DEFAULT_MODEL
  const run = env.AI.run.bind(env.AI) as unknown as VisionRun
  const input = { prompt: SCAN_PROMPT, image: `data:${type};base64,${toBase64(bytes)}`, max_tokens: 512 }

  let out: { response?: string }
  try {
    out = await run(model, input)
  } catch (e) {
    if (!/agree/i.test(String(e))) throw new ScanUnavailable(String(e))
    try {
      await run(model, { prompt: "agree" })
      out = await run(model, input)
    } catch (e2) {
      throw new ScanUnavailable(String(e2))
    }
  }
  return parseScan(out.response ?? "")
}
