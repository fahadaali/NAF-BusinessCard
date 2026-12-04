import { describe, expect, it } from "vitest"

import { dayStatus, distanceM, lateEarly, matchOffice } from "@/lib/attendance"

const shift = { startTime: "08:00", endTime: "16:00", graceMinutes: 15, workDays: "[0,1,2,3,4]" }
// إحداثيات افتراضية للاختبار — لا تمثّل موقعاً لناف
const hq = { id: "hq", name: "المقر", lat: 24.7136, lng: 46.6753, radiusM: 150 }
const branch = { id: "br", name: "الفرع", lat: 21.4858, lng: 39.1925, radiusM: 200 }

describe("المسافة والنطاق", () => {
  it("haversine بدقة معقولة", () => {
    // درجة عرض واحدة ≈ 111.2 كم
    expect(distanceM(24, 46, 25, 46)).toBeGreaterThan(111_000)
    expect(distanceM(24, 46, 25, 46)).toBeLessThan(111_400)
  })
  it("داخل النطاق", () => {
    const m = matchOffice(24.7137, 46.6754, [hq, branch])
    expect(m.office?.id).toBe("hq")
    expect(m.inside).toBe(true)
  })
  it("يختار الأقرب من عدة مواقع", () => {
    expect(matchOffice(21.486, 39.193, [hq, branch]).office?.id).toBe("br")
  })
  it("خارج النطاق يُقبل موسوماً", () => {
    const m = matchOffice(24.73, 46.69, [hq])
    expect(m.inside).toBe(false)
    expect(m.distanceM).toBeGreaterThan(150)
  })
  it("بلا موقع: خارج النطاق", () => {
    expect(matchOffice(null, null, [hq])).toEqual({ office: null, distanceM: null, inside: false })
  })
})

describe("التأخير والخروج المبكر", () => {
  it("داخل مهلة السماح لا تأخير", () => {
    expect(lateEarly(shift, 8 * 60 + 15, 16 * 60)).toEqual({ lateMinutes: 0, earlyMinutes: 0 })
  })
  it("بعد المهلة يُحسب من بداية الدوام", () => {
    expect(lateEarly(shift, 8 * 60 + 20, null).lateMinutes).toBe(20)
  })
  it("الخروج المبكر", () => {
    expect(lateEarly(shift, null, 15 * 60 + 30).earlyMinutes).toBe(30)
  })
})

describe("حال اليوم", () => {
  // 2026-12-06 أحد، 2026-12-11 جمعة
  it("غياب في يوم عمل", () => {
    expect(dayStatus("2026-12-06", shift, { holiday: false, onLeave: false, hasRecord: false })).toBe("absent")
  })
  it("راحة أسبوعية", () => {
    expect(dayStatus("2026-12-11", shift, { holiday: false, onLeave: false, hasRecord: false })).toBe("weekend")
  })
  it("العطلة الرسمية قبل الإجازة", () => {
    expect(dayStatus("2026-12-06", shift, { holiday: true, onLeave: true, hasRecord: false })).toBe("holiday")
  })
  it("الإجازة", () => {
    expect(dayStatus("2026-12-06", shift, { holiday: false, onLeave: true, hasRecord: false })).toBe("leave")
  })
})
