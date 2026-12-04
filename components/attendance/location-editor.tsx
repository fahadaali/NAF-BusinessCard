"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import { LocateFixed } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/common/controls"
import { ActionForm, FormField, SubmitBar, useFormStateContext } from "@/components/common/action-form"
import type { MapOffice, MapPoint } from "@/components/attendance/location-map"
import { saveLocation } from "@/lib/actions/attendance"
import { T } from "@/lib/terms"

const A = T.attendance.locations

// Leaflet يلمس window عند تحميله، فلا يُصيَّر على الخادم
const LocationMap = dynamic(() => import("@/components/attendance/location-map").then((m) => m.LocationMap), {
  ssr: false,
  loading: () => <div className="h-80 w-full rounded-md border border-border bg-muted" />,
})

/** ستّ خانات عشرية ≈ عشر سنتيمترات — أدقّ مما يحتاجه نطاقٌ بالأمتار. */
const round = (n: number) => Math.round(n * 1e6) / 1e6

export function LocationEditor({
  location,
  others,
}: {
  location: (MapOffice & { active: number }) | null
  others: MapOffice[]
}) {
  const [point, setPoint] = React.useState<MapPoint | null>(location ? { lat: location.lat, lng: location.lng } : null)
  const [lat, setLat] = React.useState(location ? String(location.lat) : "")
  const [lng, setLng] = React.useState(location ? String(location.lng) : "")
  const [radius, setRadius] = React.useState(String(location?.radiusM ?? 150))
  const [locating, setLocating] = React.useState(false)
  const p = location?.id ?? "new"

  const pick = React.useCallback((pt: MapPoint) => {
    const next = { lat: round(pt.lat), lng: round(pt.lng) }
    setPoint(next)
    setLat(String(next.lat))
    setLng(String(next.lng))
  }, [])

  // الكتابة اليدوية تحرّك الدبوس متى صارت القيمتان صالحتين
  function typed(nextLat: string, nextLng: string) {
    setLat(nextLat)
    setLng(nextLng)
    const a = Number(nextLat)
    const b = Number(nextLng)
    if (nextLat !== "" && nextLng !== "" && Math.abs(a) <= 90 && Math.abs(b) <= 180) setPoint({ lat: a, lng: b })
  }

  function useMine() {
    if (!("geolocation" in navigator)) return
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        pick({ lat: pos.coords.latitude, lng: pos.coords.longitude })
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 15_000 },
    )
  }

  const reset = React.useCallback(() => {
    setPoint(null)
    setLat("")
    setLng("")
    setRadius("150")
  }, [])

  const r = Number(radius)
  return (
    <ActionForm action={saveLocation.bind(null, location?.id ?? null)} keepValues={Boolean(location)}>
      {location ? null : <ResetOnSuccess onSuccess={reset} />}
      <p className="text-sm text-muted-foreground">{A.hint}</p>
      <LocationMap value={point} radiusM={Number.isFinite(r) && r > 0 ? r : 150} others={others} onPick={pick} label={A.title} />
      <div>
        <Button type="button" variant="outline" onClick={useMine} disabled={locating}>
          <LocateFixed aria-hidden="true" />
          {locating ? T.attendance.locating : A.myLocation}
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField name="name" label={A.name} htmlFor={`${p}-name`} className="sm:col-span-2">
          <Input id={`${p}-name`} name="name" defaultValue={location?.name ?? ""} />
        </FormField>
        <FormField name="lat" label={A.lat} htmlFor={`${p}-lat`}>
          <Input id={`${p}-lat`} name="lat" inputMode="decimal" dir="ltr" value={lat} onChange={(e) => typed(e.target.value, lng)} />
        </FormField>
        <FormField name="lng" label={A.lng} htmlFor={`${p}-lng`}>
          <Input id={`${p}-lng`} name="lng" inputMode="decimal" dir="ltr" value={lng} onChange={(e) => typed(lat, e.target.value)} />
        </FormField>
        <FormField name="radiusM" label={A.radius} htmlFor={`${p}-radius`}>
          <Input
            id={`${p}-radius`}
            name="radiusM"
            type="number"
            min={10}
            max={5000}
            step={10}
            value={radius}
            onChange={(e) => setRadius(e.target.value)}
          />
        </FormField>
        {location ? (
          <label className="flex items-center gap-2 self-end text-sm">
            <input type="checkbox" name="active" defaultChecked={location.active === 1} className="size-4 accent-primary" />
            {A.active}
          </label>
        ) : null}
      </div>
      <SubmitBar label={location ? T.actions.save : A.add} pendingLabel={T.loading.saving} />
    </ActionForm>
  )
}

/** يفرّغ الحالة المضبوطة عند نجاح الإضافة، كما يفرّغ ActionForm حقوله. */
function ResetOnSuccess({ onSuccess }: { onSuccess: () => void }) {
  const state = useFormStateContext()
  React.useEffect(() => {
    if (state.ok) onSuccess()
  }, [state.ok, state.nonce, onSuccess])
  return null
}
