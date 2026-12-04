import { describe, expect, it } from "vitest"
import { can, isRole, ROLES } from "@/lib/auth/roles"

describe("الصلاحيات", () => {
  it("الموظف يملك ما يخصّه وحده", () => {
    expect(can("employee", "self")).toBe(true)
    expect(can("employee", "team.approve")).toBe(false)
    expect(can("employee", "employees.view")).toBe(false)
    expect(can("employee", "payroll.manage")).toBe(false)
  })
  it("المدير يوافق على فريقه ولا يرى كل الموظفين", () => {
    expect(can("manager", "team.approve")).toBe(true)
    expect(can("manager", "employees.view")).toBe(false)
  })
  it("الموارد البشرية تدير الموظفين والرواتب دون الإعدادات", () => {
    expect(can("hr", "employees.manage")).toBe(true)
    expect(can("hr", "payroll.manage")).toBe(true)
    expect(can("hr", "settings.manage")).toBe(false)
    expect(can("hr", "audit.view")).toBe(false)
  })
  it("المسؤول يملك كل الصلاحيات", () => {
    for (const p of ["settings.manage", "audit.view", "payroll.manage"] as const) expect(can("admin", p)).toBe(true)
  })
  it("يرفض دوراً غير معروف", () => {
    expect(isRole("viewer")).toBe(false)
    expect(ROLES.every(isRole)).toBe(true)
  })
})
