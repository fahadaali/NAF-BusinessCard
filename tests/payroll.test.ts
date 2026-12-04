import { describe, expect, it } from "vitest"

import { DEFAULT_GOSI, computeItem, daysInMonth, daysWithin, gosi, paidDays, sickUnpaidDays } from "../lib/payroll"

const salary = { basic: 1_000_000, housing: 250_000, transport: 100_000, other: 0 } // 10,000 + 2,500 + 1,000 ريال

describe("الأيام", () => {
  it("أيام الشهر", () => {
    expect(daysInMonth("2026-02")).toBe(28)
    expect(daysInMonth("2028-02")).toBe(29)
    expect(daysInMonth("2026-12")).toBe(31)
  })
  it("الشهر الكامل ثلاثون، وشهر التعيين بما خُدم", () => {
    expect(paidDays("2026-12", "2020-01-01")).toBe(30)
    expect(paidDays("2026-12", null)).toBe(30)
    expect(paidDays("2026-12", "2026-12-01")).toBe(30)
    expect(paidDays("2026-12", "2026-12-15")).toBe(16) // 17 من 31 يوماً = 16.45 من ثلاثين
    // اليوم الثاني من شهرٍ طويل أو قصير: يومٌ فائت لا أكثر
    expect(paidDays("2026-01", "2026-01-02")).toBe(29)
    expect(paidDays("2026-02", "2026-02-02")).toBe(29)
    expect(paidDays("2026-12", "2027-01-01")).toBe(0)
  })
  it("أيام الإجازة داخل الشهر", () => {
    expect(daysWithin("2026-11-28", "2026-12-03", "2026-12")).toBe(3)
    expect(daysWithin("2026-11-01", "2026-11-05", "2026-12")).toBe(0)
  })
})

describe("التأمينات", () => {
  it("سعودي على النظام الجديد: الأساسي والسكن", () => {
    const g = gosi(salary, "saudi_new", DEFAULT_GOSI)
    expect(g.base).toBe(1_250_000)
    expect(g.employee).toBe(150_000) // 11% + 1%
    expect(g.employer).toBe(175_000) // 11% + 1% + 2%
  })
  it("سعودي على النظام السابق", () => {
    expect(gosi(salary, "saudi_old", DEFAULT_GOSI).employee).toBe(125_000) // 9% + 1%
  })
  it("غير السعودي: الأخطار على صاحب العمل وحده", () => {
    const g = gosi(salary, "non_saudi", DEFAULT_GOSI)
    expect(g.employee).toBe(0)
    expect(g.employer).toBe(25_000)
  })
  it("الحد الأعلى 45,000", () => {
    const g = gosi({ basic: 5_000_000, housing: 1_000_000, transport: 0, other: 0 }, "saudi_new", DEFAULT_GOSI)
    expect(g.base).toBe(4_500_000)
  })
  it("بلا فئة لا اشتراك", () => {
    expect(gosi(salary, null, DEFAULT_GOSI).employee).toBe(0)
  })
})

describe("المرضية", () => {
  it("الأرباع تُوزّع من أول الإجازة", () => {
    // 4 أيام: يومان كاملان، يوم بثلاثة أرباع، يوم بلا أجر
    const leave = { startDate: "2026-12-30", days: 4, payTiers: { full: 2, threeQuarter: 1, unpaid: 1 } }
    expect(sickUnpaidDays(leave, "2026-12")).toBe(0)
    expect(sickUnpaidDays(leave, "2027-01")).toBe(1.25)
  })
})

describe("البند", () => {
  it("الخصومات على أساس الراتب ÷ 30", () => {
    const r = computeItem(
      { salary, hireDate: "2020-01-01", gosiClass: "saudi_new", absentDays: 1, unpaidLeaveDays: 2, lateMinutes: 48, shiftMinutes: 480, additions: 50_000, deductions: 10_000 },
      "2026-12",
      DEFAULT_GOSI,
    )
    expect(r.absenceDeduction).toBe(45_000) // 13,500 ÷ 30
    expect(r.unpaidLeaveDeduction).toBe(90_000)
    expect(r.lateDeduction).toBe(4_500) // عُشر يوم
    expect(r.net).toBe(1_350_000 + 50_000 - 10_000 - 45_000 - 90_000 - 4_500 - 150_000)
  })
  it("شهر التعيين يتناسب، والتأمينات معه", () => {
    const r = computeItem(
      { salary, hireDate: "2026-12-16", gosiClass: "saudi_new", absentDays: 0, unpaidLeaveDays: 0, lateMinutes: 0, shiftMinutes: 480, additions: 0, deductions: 0 },
      "2026-12",
      DEFAULT_GOSI,
    )
    expect(r.paidDays).toBe(15) // 16 من 31 يوماً
    expect(r.basic).toBe(500_000)
    expect(r.gosiEmployee).toBe(75_000) // 12% من 6,250
  })
})
