// قواعد الحضور: دوال صافية تُختبر في tests/attendance.test.ts.
// الاستيراد نسبيّ عن قصد: worker.ts يستعملها في الإقفال اليومي خارج Next.
import { weekday } from "./time"

export interface Office {
  id: string
  name: string
  lat: number
  lng: number
  radiusM: number
}

export interface ShiftRule {
  startTime: string // HH:MM
  endTime: string
  graceMinutes: number
  workDays: string // JSON — 0 = الأحد
}

export type DayStatus = "present" | "absent" | "leave" | "holiday" | "weekend"

const EARTH_RADIUS_M = 6_371_000

/** المسافة بين نقطتين بالمتر (haversine). */
export function distanceM(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(lat2 - lat1)
  const dLng = rad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a))
}

/**
 * أقرب موقع مكتب، وهل التسجيل داخل نطاقه. بلا مواقع أو بلا إحداثيات يُعدّ
 * خارج النطاق: يُقبل التسجيل موسوماً ولا يُرفض (قرار ناف).
 */
export function matchOffice(
  lat: number | null,
  lng: number | null,
  offices: readonly Office[],
): { office: Office | null; distanceM: number | null; inside: boolean } {
  if (lat === null || lng === null || offices.length === 0) return { office: null, distanceM: null, inside: false }
  let best: Office | null = null
  let bestDistance = Infinity
  for (const o of offices) {
    const d = distanceM(lat, lng, o.lat, o.lng)
    if (d < bestDistance) {
      best = o
      bestDistance = d
    }
  }
  return { office: best, distanceM: Math.round(bestDistance), inside: best !== null && bestDistance <= best.radiusM }
}

export function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number)
  return h * 60 + m
}

/**
 * التأخير والخروج المبكر بالدقائق. التأخير يُحسب من بداية الدوام متى تجاوز
 * مهلة السماح؛ فمن وصل بعد المهلة بدقيقة تأخّر بقدر المهلة ودقيقة.
 */
export function lateEarly(shift: ShiftRule, inMin: number | null, outMin: number | null) {
  const start = minutesOf(shift.startTime)
  const end = minutesOf(shift.endTime)
  const late = inMin !== null && inMin > start + shift.graceMinutes ? inMin - start : 0
  const early = outMin !== null && outMin < end ? end - outMin : 0
  return { lateMinutes: late, earlyMinutes: early }
}

export function workDaysOf(shift: Pick<ShiftRule, "workDays">): number[] {
  try {
    const v = JSON.parse(shift.workDays)
    return Array.isArray(v) ? v.filter((d): d is number => typeof d === "number") : []
  } catch {
    return [0, 1, 2, 3, 4]
  }
}

/**
 * حال يومٍ لموظف بلا تسجيل. العطلة الرسمية أولاً ثم الإجازة ثم الراحة
 * الأسبوعية، وما بقي من أيام العمل غياب.
 */
export function dayStatus(
  date: string,
  shift: Pick<ShiftRule, "workDays">,
  opts: { holiday: boolean; onLeave: boolean; hasRecord: boolean },
): DayStatus {
  if (opts.hasRecord) return "present"
  if (opts.holiday) return "holiday"
  if (opts.onLeave) return "leave"
  if (!workDaysOf(shift).includes(weekday(date))) return "weekend"
  return "absent"
}
