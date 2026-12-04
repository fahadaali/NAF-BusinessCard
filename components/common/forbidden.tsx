import { Lock } from "lucide-react"

import { T } from "@/lib/terms"

/** عضوٌ داخل المنصة بلغ صفحةً لا يملكها — `Lock` لا `ShieldX` (naf-icons.md). */
export function Forbidden() {
  return (
    <p className="flex items-center gap-2 text-muted-foreground">
      <Lock size={20} aria-hidden="true" />
      <span>{T.forbiddenPage}</span>
    </p>
  )
}
