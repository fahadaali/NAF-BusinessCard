import { getCurrentUser } from "@/lib/auth/session"
import { getDb, getEnv } from "@/lib/db"
import type { WalletEnv } from "@/lib/wallet/config"
import { googleSaveUrl } from "@/lib/wallet/sync"

/** يحوّل إلى صفحة «الحفظ في Google Wallet» برابطٍ موقّع لبطاقة الموظف نفسه. */
export async function GET() {
  const user = await getCurrentUser()
  if (!user) return new Response(null, { status: 401 })
  const url = await googleSaveUrl(getDb(), getEnv() as CloudflareEnv & WalletEnv, user.employee.id)
  if (!url) return new Response(null, { status: 404 })
  return Response.redirect(url, 302)
}
