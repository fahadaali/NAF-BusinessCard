import { WALLET_PNG } from "@/lib/wallet/assets.generated"

/** شعار البطاقة لـ Google Wallet: تجلبه Google من رابط عام بصيغة PNG. */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  const data = WALLET_PNG[file]
  if (!data) return new Response(null, { status: 404 })
  const bin = atob(data)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Response(bytes, { headers: { "content-type": "image/png", "cache-control": "public, max-age=86400" } })
}
