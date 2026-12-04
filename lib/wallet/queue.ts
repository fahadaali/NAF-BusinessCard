import "server-only"
import { getEnv } from "@/lib/db"

export interface WalletJob {
  type: "update"
  employeeIds: string[]
  /** نصٌّ يظهر على شاشة القفل مع التحديث — إشعار المحفظة */
  message?: string
}

/**
 * يرسل تحديث بطاقات المحفظة إلى الطابور، فيعالجها worker.ts دفعاتٍ خارج
 * طلب المستخدم. وبلا طابور (التطوير المحلي) يُتجاهل بصمت: البطاقة تُجلب
 * محدّثةً عند فتحها التالي على أي حال.
 */
export async function enqueueWalletUpdate(employeeIds: string[], message?: string) {
  const env = getEnv() as CloudflareEnv & { WALLET_QUEUE?: Queue<WalletJob> }
  if (!env.WALLET_QUEUE || employeeIds.length === 0) return
  for (let i = 0; i < employeeIds.length; i += 50) {
    await env.WALLET_QUEUE.send({ type: "update", employeeIds: employeeIds.slice(i, i + 50), message })
  }
}
