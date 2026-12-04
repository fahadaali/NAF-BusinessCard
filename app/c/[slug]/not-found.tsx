import { NafLogo } from "@/components/naf-logo"
import { T } from "@/lib/terms"

/** بطاقة غير موجودة أو معطّلة. لا تُعرف لغة الزائر هنا فتُكتب الرسالة باللغتين. */
export default function CardNotFound() {
  return (
    <main className="min-h-dvh bg-surface-deep flex flex-col items-center justify-center gap-4 p-4 text-center">
      <NafLogo className="h-12" onSurface="deep" />
      <p className="text-surface-deep-foreground">{T.card.public.ar.notFound}</p>
      <p lang="en" dir="ltr" className="text-surface-deep-muted">
        {T.card.public.en.notFound}
      </p>
    </main>
  )
}
