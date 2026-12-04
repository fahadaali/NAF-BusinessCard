import { describe, expect, it } from "vitest"
import { eachDate, riyadhMinutesOfDay, todayRiyadh, weekday } from "@/lib/time"

describe("توقيت الرياض", () => {
  it("اليوم يتقدّم عند 21:00 UTC", () => {
    expect(todayRiyadh(new Date("2026-12-04T20:59:00Z"))).toBe("2026-12-04")
    expect(todayRiyadh(new Date("2026-12-04T21:00:00Z"))).toBe("2026-12-05")
  })
  it("دقائق اليوم بتوقيت الرياض", () => {
    expect(riyadhMinutesOfDay(Date.parse("2026-12-04T05:15:00Z") / 1000)).toBe(8 * 60 + 15)
  })
  it("يوم الأسبوع والمدى", () => {
    expect(weekday("2026-12-06")).toBe(0) // الأحد
    expect(eachDate("2026-12-30", "2027-01-02")).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"])
  })
})
