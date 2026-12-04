import { getDb, getEnv } from "@/lib/db"
import type { WalletEnv } from "@/lib/wallet/config"
import { handlePassKit } from "@/lib/wallet/passkit"

// عام في worker.ts (PUBLIC_PREFIXES): يصادَق برمز البطاقة لا بالجلسة.
type Ctx = { params: Promise<{ path: string[] }> }

async function handle(request: Request, { params }: Ctx) {
  const { path } = await params
  return handlePassKit(getDb(), getEnv() as CloudflareEnv & WalletEnv, request, path)
}

export { handle as GET, handle as POST, handle as DELETE }
