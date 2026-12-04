import { describe, expect, it } from "vitest"

import { annualEntitlement } from "../lib/leave"
import { computeItem, DEFAULT_GOSI, paidDays } from "../lib/payroll"
import { awardShare, endOfServiceAward, fullAward, leaveEncashment, serviceSpan } from "../lib/settlement"

const wage = 1_350_000 // 13,500 ريال: أساسي وسكن ونقل

describe("مدة الخدمة", () => {
  it("سنوات كاملة", () => {
    expect(serviceSpan("2020-01-01", "2024-12-31")).toBe(5)
  })
  it("كسر السنة بنسبة ما قضاه منها — م84", () => {
    // نصف سنة بعد ثلاث سنوات كاملة تقريباً
    expect(serviceSpan("2021-01-01", "2024-06-30")).toBeCloseTo(3 + 182 / 366, 6)
  })
  it("قبل التعيين لا خدمة", () => {
    expect(serviceSpan("2026-05-01", "2026-04-30")).toBe(0)
  })
})

describe("المكافأة — م84", () => {
  it("نصف شهر عن كل سنة من الخمس الأولى", () => {
    expect(fullAward(4, wage)).toBe(2 * wage)
  })
  it("وشهر عن كل سنة بعدها", () => {
    expect(fullAward(8, wage)).toBe(2.5 * wage + 3 * wage)
  })
})

describe("الاستقالة — م85", () => {
  it("دون سنتين لا شيء", () => expect(awardShare("resignation", 1.99)).toBe(0))
  it("من سنتين إلى خمس: الثلث", () => {
    expect(awardShare("resignation", 2)).toBeCloseTo(1 / 3)
    expect(awardShare("resignation", 5)).toBeCloseTo(1 / 3)
  })
  it("فوق خمس ودون عشر: الثلثان", () => {
    expect(awardShare("resignation", 5.01)).toBeCloseTo(2 / 3)
    expect(awardShare("resignation", 9.99)).toBeCloseTo(2 / 3)
  })
  it("عشر فأكثر: كاملة", () => expect(awardShare("resignation", 10)).toBe(1))
  it("م80 بلا مكافأة، وم81 وم87 كاملة", () => {
    expect(awardShare("article80", 12)).toBe(0)
    expect(awardShare("article81", 1)).toBe(1)
    expect(awardShare("marriage_birth", 1)).toBe(1)
    expect(awardShare("force_majeure", 1)).toBe(1)
  })
  it("مستقيل بعد ست سنوات كاملة", () => {
    const r = endOfServiceAward({ hireDate: "2020-01-01", lastDay: "2025-12-31", reason: "resignation", monthlyWage: wage })
    expect(r.years).toBe(6)
    expect(r.full).toBe(3.5 * wage)
    expect(r.amount).toBe(Math.round((3.5 * wage * 2) / 3))
  })
})

describe("بدل الإجازة — م111", () => {
  it("أجر اليوم ثلاثون من الشهر", () => {
    expect(leaveEncashment(10, wage)).toBe(450_000)
    expect(leaveEncashment(-2, wage)).toBe(0)
  })
  it("استحقاق سنة الانتهاء بالتناسب حتى آخر يوم", () => {
    const rule = { kind: "annual", annualDays: 21, seniorDays: 30, seniorAfterYears: 5, minServiceYears: null, gender: null, excludeHolidays: 1, maxPerRequest: null, requiresAttachment: 0 }
    expect(annualEntitlement(rule, "2020-01-01", 2026)).toBe(30)
    // 181 يوماً من 365
    expect(annualEntitlement(rule, "2023-01-01", 2026, "2026-06-30")).toBeCloseTo((21 * 181) / 365, 2)
    expect(annualEntitlement(rule, "2023-01-01", 2027, "2026-06-30")).toBe(0)
  })
})

describe("شهر انتهاء الخدمة", () => {
  it("يُصرف ما خدمه منه", () => {
    expect(paidDays("2026-12", "2020-01-01", "2026-12-15")).toBe(15) // 15 من 31
    expect(paidDays("2026-12", "2020-01-01", "2026-12-31")).toBe(30)
    expect(paidDays("2026-12", "2020-01-01", "2026-11-30")).toBe(0)
    expect(paidDays("2026-12", "2026-12-10", "2026-12-20")).toBe(11) // 11 من 31 = 10.6
  })
  it("التسوية تدخل في الصافي", () => {
    const salary = { basic: 1_000_000, housing: 250_000, transport: 100_000, other: 0 }
    const base = { salary, hireDate: "2020-01-01", lastDay: "2026-12-31", gosiClass: null, absentDays: 0, unpaidLeaveDays: 0, lateMinutes: 0, shiftMinutes: 480, additions: 0, deductions: 0 }
    const plain = computeItem(base, "2026-12", DEFAULT_GOSI)
    const settled = computeItem({ ...base, eosAward: 500_000, leaveEncashment: 45_000 }, "2026-12", DEFAULT_GOSI)
    expect(settled.net - plain.net).toBe(545_000)
  })
})
