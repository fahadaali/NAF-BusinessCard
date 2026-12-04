import type { NextConfig } from "next"
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare"

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
}

export default nextConfig

// يتيح ربط D1 وKV وR2 المحلية أثناء `next dev`. الروابط البعيدة (Workers AI)
// تحتاج رمز Cloudflare، فتُطفأ ما لم يُضبط NAF_REMOTE_BINDINGS=1.
initOpenNextCloudflareForDev({ remoteBindings: process.env.NAF_REMOTE_BINDINGS === "1" })
