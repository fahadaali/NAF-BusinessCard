import { describe, expect, it } from "vitest"

import {
  addYears,
  annualEntitlement,
  balance,
  checkLeave,
  countLeaveDays,
  serviceYears,
  sickPayTiers,
  sickUsage,
  type LeaveRule,
} from "@/lib/leave"

// القيم كما في migrations/0002_seed_types.sql
const annual: LeaveRule = {
  kind: "annual",
  annualDays: 21,
  seniorDays: 30,
  seniorAfterYears: 5,
  minServiceYears: null,
  gender: null,
  excludeHolidays: 1,
  maxPerRequest: null,
  requiresAttachment: 0,
}
const hajj: LeaveRule = { ...annual, kind: "once", annualDays: 15, seniorDays: null, seniorAfterYears: null, minServiceYears: 2, excludeHolidays: 0, maxPerRequest: 15 }
const sick: LeaveRule = { ...annual, kind: "sick", annualDays: 120, seniorDays: null, seniorAfterYears: null, excludeHolidays: 0, requiresAttachment: 1 }
const maternity: LeaveRule = { ...annual, kind: "event", annualDays: 84, seniorDays: null, seniorAfterYears: null, excludeHolidays: 0, gender: "female", maxPerRequest: 84 }

const base = { employee: { gender: "male", hireDate: "2020-01-01" }, hasAttachment: false, existing: [] }

describe("التواريخ", () => {
  it("يضيف سنوات ويعالج 29 فبراير", () => {
    expect(addYears("2021-03-01", 5)).toBe("2026-03-01")
    expect(addYears("2024-02-29", 1)).toBe("2025-02-28")
  })
  it("سنوات الخدمة الكاملة", () => {
    expect(serviceYears("2021-03-01", "2026-02-28")).toBe(4)
    expect(serviceYears("2021-03-01", "2026-03-01")).toBe(5)
  })
})

describe("أيام الإجازة — بالتقويم", () => {
  const holidays = new Set(["2026-09-23"])
  it("تحتسب كل الأيام شاملة الطرفين", () => {
    expect(countLeaveDays("2026-09-20", "2026-09-26", new Set(), true)).toBe(7)
  })
  it("العطلة الرسمية لا تُخصم من السنوية — اللائحة م24", () => {
    expect(countLeaveDays("2026-09-20", "2026-09-26", holidays, true)).toBe(6)
  })
  it("وتُحتسب في الأنواع الأخرى", () => {
    expect(countLeaveDays("2026-09-20", "2026-09-26", holidays, false)).toBe(7)
  })
})

describe("استحقاق السنوية — م109، كاملاً في يناير", () => {
  it("21 يوماً قبل خمس سنوات", () => {
    expect(annualEntitlement(annual, "2023-09-01", 2026)).toBe(21)
  })
  it("30 يوماً بعد خمس سنوات", () => {
    expect(annualEntitlement(annual, "2020-01-01", 2026)).toBe(30)
  })
  it("سنة بلوغ الخمس تُقسم ولا تنقص عن النظام", () => {
    const v = annualEntitlement(annual, "2021-07-02", 2026)
    expect(v).toBeGreaterThan(21)
    expect(v).toBeLessThan(30)
  })
  it("بالتناسب في سنة التعيين", () => {
    expect(annualEntitlement(annual, "2026-07-02", 2026)).toBeCloseTo((21 * 183) / 365, 1)
  })
  it("صفر لمن يُعيَّن بعد السنة", () => {
    expect(annualEntitlement(annual, "2027-01-01", 2026)).toBe(0)
  })
  it("الرصيد المتاح", () => {
    expect(balance({ entitled: 21, carried: 3, adjusted: -1, used: 10, pending: 2 }).available).toBe(11)
  })
})

describe("المرضية — م117", () => {
  it("يوزّع على الأدوار الثلاثة", () => {
    expect(sickPayTiers(0, 40)).toEqual({ full: 30, threeQuarter: 10, unpaid: 0, beyond: 0 })
    expect(sickPayTiers(85, 40)).toEqual({ full: 0, threeQuarter: 5, unpaid: 30, beyond: 5 })
  })
  it("السنة تبدأ من أول إجازة مرضية", () => {
    const prev = [
      { startDate: "2026-01-10", days: 20 },
      { startDate: "2026-06-01", days: 15 },
    ]
    expect(sickUsage(prev, "2026-12-01")).toEqual({ windowStart: "2026-01-10", usedBefore: 35 })
    expect(sickUsage(prev, "2027-01-10")).toEqual({ windowStart: "2027-01-10", usedBefore: 0 })
  })
  it("يرفض ما يتجاوز 120 يوماً في السنة", () => {
    const err = checkLeave({ ...base, rule: sick, hasAttachment: true, start: "2026-05-01", end: "2026-05-30", days: 30, sickUsedBefore: 100 })
    expect(err).toEqual({ code: "sickExhausted", remaining: 20 })
  })
})

describe("موانع الطلب", () => {
  it("الرصيد لا يكفي", () => {
    expect(checkLeave({ ...base, rule: annual, start: "2026-05-01", end: "2026-05-10", days: 10, available: 4 })).toEqual({
      code: "balance",
      available: 4,
    })
  })
  it("الحج بعد سنتين ومرة واحدة — م114", () => {
    const fresh = { ...base, employee: { gender: "male", hireDate: "2025-06-01" } }
    expect(checkLeave({ ...fresh, rule: hajj, start: "2026-05-20", end: "2026-06-01", days: 13 })?.code).toBe("service")
    expect(checkLeave({ ...base, rule: hajj, start: "2026-05-20", end: "2026-06-01", days: 13, alreadyTaken: true })?.code).toBe("once")
    expect(checkLeave({ ...base, rule: hajj, start: "2026-05-20", end: "2026-06-10", days: 22 })?.code).toBe("maxPerRequest")
  })
  it("إجازة الوضع للمرأة العاملة", () => {
    expect(checkLeave({ ...base, rule: maternity, start: "2026-05-01", end: "2026-05-10", days: 10 })?.code).toBe("gender")
  })
  it("التداخل مع إجازة قائمة", () => {
    const existing = [{ startDate: "2026-05-05", endDate: "2026-05-07" }]
    expect(checkLeave({ ...base, existing, rule: annual, start: "2026-05-07", end: "2026-05-08", days: 2, available: 20 })?.code).toBe("overlap")
  })
  it("المستند المؤيد", () => {
    expect(checkLeave({ ...base, rule: sick, start: "2026-05-01", end: "2026-05-02", days: 2, sickUsedBefore: 0 })?.code).toBe("attachment")
  })
  it("طلب سليم", () => {
    expect(checkLeave({ ...base, rule: annual, start: "2026-05-01", end: "2026-05-05", days: 5, available: 21 })).toBeNull()
  })
})
