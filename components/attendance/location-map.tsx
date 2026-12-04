"use client"

import * as React from "react"
import type * as Leaflet from "leaflet"
import "leaflet/dist/leaflet.css"

export interface MapPoint {
  lat: number
  lng: number
}

export interface MapOffice extends MapPoint {
  id: string
  name: string
  radiusM: number
}

// الرياض حين لا يوجد موقع بعد
const FALLBACK: MapPoint = { lat: 24.7136, lng: 46.6753 }

/** يقرأ رمز لون من الجذر: Leaflet يرسم SVG بخصائص لا تقبل var(). */
function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

/**
 * خريطة OpenStreetMap لتحديد موقع المكتب: النقر يضع الدبوس، والدبوس يُسحب،
 * والدائرة نطاق التسجيل. Leaflet يُحمَّل في المتصفح وحده.
 * الحاوية ltr لأن أدوات Leaflet مبنية على اتجاهٍ فيزيائي.
 */
export function LocationMap({
  value,
  radiusM,
  others,
  onPick,
  label,
}: {
  value: MapPoint | null
  radiusM: number
  others: MapOffice[]
  onPick: (p: MapPoint) => void
  label: string
}) {
  const box = React.useRef<HTMLDivElement>(null)
  const map = React.useRef<Leaflet.Map | null>(null)
  const lib = React.useRef<typeof Leaflet | null>(null)
  const pin = React.useRef<Leaflet.Marker | null>(null)
  const ring = React.useRef<Leaflet.Circle | null>(null)
  const pickRef = React.useRef(onPick)
  const [ready, setReady] = React.useState(false)

  React.useEffect(() => {
    pickRef.current = onPick
  }, [onPick])

  // تهيئة الخريطة مرة واحدة
  React.useEffect(() => {
    let cancelled = false
    import("leaflet").then((mod) => {
      const L = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as unknown as typeof Leaflet)
      if (cancelled || !box.current || map.current) return
      lib.current = L
      const start = value ?? others[0] ?? FALLBACK
      const m = L.map(box.current, { zoomControl: true }).setView([start.lat, start.lng], value || others.length ? 16 : 11)
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m)
      m.on("click", (e: Leaflet.LeafletMouseEvent) => pickRef.current({ lat: e.latlng.lat, lng: e.latlng.lng }))
      map.current = m
      setReady(true)
    })
    return () => {
      cancelled = true
      map.current?.remove()
      map.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // المواقع الأخرى: دوائر هادئة للمرجع
  React.useEffect(() => {
    const L = lib.current
    const m = map.current
    if (!ready || !L || !m) return
    const muted = token("--muted-foreground")
    const layer = L.layerGroup(
      others.map((o) =>
        L.circle([o.lat, o.lng], { radius: o.radiusM, color: muted, weight: 1, fillOpacity: 0.08, interactive: false }).bindTooltip(
          o.name,
        ),
      ),
    ).addTo(m)
    return () => {
      layer.remove()
    }
  }, [ready, others])

  // الدبوس والدائرة يتبعان القيمة
  React.useEffect(() => {
    const L = lib.current
    const m = map.current
    if (!ready || !L || !m) return
    if (!value) {
      pin.current?.remove()
      ring.current?.remove()
      pin.current = null
      ring.current = null
      return
    }
    const primary = token("--primary")
    if (!pin.current) {
      const icon = L.divIcon({
        className: "",
        html: '<span class="block size-5 rounded-full border-2 border-background bg-primary shadow-md"></span>',
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      })
      pin.current = L.marker([value.lat, value.lng], { icon, draggable: true, keyboard: true, title: label }).addTo(m)
      pin.current.on("dragend", () => {
        const p = pin.current!.getLatLng()
        pickRef.current({ lat: p.lat, lng: p.lng })
      })
      ring.current = L.circle([value.lat, value.lng], { radius: radiusM, color: primary, weight: 2, fillOpacity: 0.15 }).addTo(m)
    } else {
      pin.current.setLatLng([value.lat, value.lng])
      ring.current?.setLatLng([value.lat, value.lng])
    }
    ring.current?.setRadius(radiusM)
    if (!m.getBounds().contains([value.lat, value.lng])) m.panTo([value.lat, value.lng])
  }, [ready, value, radiusM, label])

  return (
    <div
      ref={box}
      dir="ltr"
      role="application"
      aria-label={label}
      className="relative z-0 h-80 w-full overflow-hidden rounded-md border border-border bg-muted"
    />
  )
}
