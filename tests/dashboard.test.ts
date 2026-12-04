import { describe, expect, it } from "vitest"

import type { DayRow } from "@/lib/attendance-report"
import { teamBuckets } from "@/lib/dashboard-core"

const emp = { id: "e", nameAr: "س", employeeNo: "1", shiftId: null, hireDate: null }
const row = (status: DayRow["status"], late = 0): DayRow => ({
  employee: emp,
  status,
  record: status === "present" ? ({ lateMinutes: late } as DayRow["record"]) : null,
})

describe("teamBuckets", () => {
  it("يفرّق الحاضر في وقته عن المتأخر، ومن لم يُحكم عليه بعد", () => {
    const b = teamBuckets([row("present"), row("present", 12), row(null), row("absent"), row("leave"), row("holiday"), row("weekend")])
    expect(b).toEqual({ present: 1, late: 1, notYet: 1, absent: 1, onLeave: 1, off: 2 })
  })
  it("فريق فارغ أصفار", () => {
    expect(Object.values(teamBuckets([])).every((n) => n === 0)).toBe(true)
  })
})
