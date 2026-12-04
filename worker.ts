// بوّابة المنصة على Cloudflare Workers.
//
// كل طلب يمرّ من هنا قبل Next.js: naf-auth يتحقّق من الجلسة ويجدّدها،
// ويستقبل رمز العبور من naf-id، ويُنهي الجلسات بإشعار الخروج الخلفي.
// ثم تُحقن هوية الداخل في ترويسة داخلية تقرؤها الصفحات عبر lib/auth/session.ts.
//
// الترويسة الداخلية تُمحى من كل طلب وارد أولاً، فلا يستطيع متصفّحٌ أن
// يرسلها بنفسه: كل حركة المرور تمرّ بهذه البوّابة.
import {
  authenticate,
  createConfig,
  handleBackchannelLogout,
  handleCallback,
  handleLogout,
} from "naf-auth"

// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- الملف يُولَّد عند البناء فقد يغيب
// @ts-ignore: يُولَّد عند `opennextjs-cloudflare build`
import { default as nextHandler } from "./.open-next/worker.js"

export const USER_HEADER = "x-naf-user"

const PUBLIC_PATHS = [
  "/auth/callback",
  "/auth/logout",
  "/auth/backchannel-logout",
  "/denied",
  "/health",
  "/favicon.ico",
  "/icon.svg",
  "/manifest.webmanifest",
]

const PUBLIC_PREFIXES = [
  "/_next/",
  "/brand/",
  "/c/", // صفحة البطاقة العامة وملف vCard
  "/verify/", // التحقق من صحة خطاب
  "/api/wallet/apple/v1/", // خدمة PassKit — تُصادَق برمز البطاقة لا بالجلسة
  "/api/public/",
]

function authConfig(env: CloudflareEnv) {
  return createConfig(env, {
    publicPaths: PUBLIC_PATHS,
    publicPrefixes: PUBLIC_PREFIXES,
    apiPrefixes: ["/api/"],
    onError: (code: string) => console.warn("naf-auth", code),
  })
}

const gateway = {
  async fetch(request: Request, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)
    const config = authConfig(env)

    if (url.pathname === "/auth/callback") return handleCallback(request, env, config)
    if (url.pathname === "/auth/logout") return handleLogout(request, env, config)
    if (url.pathname === "/auth/backchannel-logout" && request.method === "POST") {
      return handleBackchannelLogout(request, env, config)
    }
    if (url.pathname === "/health") return new Response("ok")

    const headers = new Headers(request.headers)
    headers.delete(USER_HEADER)

    const result = await authenticate(request, env, config)
    if (result.response) return result.response

    if (result.user) {
      const identity = {
        id: result.user.id,
        role: result.user.role,
        email: result.claims?.email ?? null,
        name: result.claims?.name ?? null,
      }
      headers.set(USER_HEADER, encodeURIComponent(JSON.stringify(identity)))
    }

    return nextHandler.fetch(new Request(request, { headers }), env, ctx)
  },
}

export default gateway
