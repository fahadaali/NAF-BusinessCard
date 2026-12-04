"use client"

import * as React from "react"
import { Fingerprint } from "lucide-react"

import { Button } from "@/components/ui/button"
import { FormMessage } from "@/components/common/action-form"
import { punch } from "@/lib/actions/attendance"
import { initialFormState } from "@/lib/forms"
import { T } from "@/lib/terms"

const A = T.attendance

/** يقرأ الموقع بدقة عالية. الرفض أو المهلة لا يمنعان التسجيل: يُرسل بلا موقع. */
function locate(): Promise<GeolocationPosition | null> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve(null)
    navigator.geolocation.getCurrentPosition(resolve, () => resolve(null), {
      enableHighAccuracy: true,
      timeout: 15_000,
      maximumAge: 0,
    })
  })
}

/** زرّ التسجيل الكبير: الحضور ثم الانصراف. الوقت يأخذه الخادم لا الجهاز. */
export function PunchButton({ kind }: { kind: "in" | "out" | null }) {
  const [state, action, pending] = React.useActionState(punch, initialFormState)
  const [locating, setLocating] = React.useState(false)

  async function onClick() {
    if (!kind) return
    setLocating(true)
    const pos = await locate()
    setLocating(false)
    const fd = new FormData()
    fd.set("kind", kind)
    if (pos) {
      fd.set("lat", String(pos.coords.latitude))
      fd.set("lng", String(pos.coords.longitude))
      fd.set("accuracy", String(pos.coords.accuracy))
    }
    React.startTransition(() => action(fd))
  }

  const busy = locating || pending
  return (
    <div className="flex flex-col items-center gap-3">
      {kind ? (
        <Button type="button" size="lg" className="w-full sm:w-auto sm:min-w-64" onClick={onClick} disabled={busy}>
          <Fingerprint aria-hidden="true" />
          {locating ? A.locating : pending ? T.loading.saving : kind === "in" ? A.checkIn : A.checkOut}
        </Button>
      ) : (
        <p className="font-medium">{A.alreadyOut}</p>
      )}
      <FormMessage state={state} />
    </div>
  )
}
