import { describe, expect, it } from "vitest"

import { stageOf } from "../lib/expiry"
import { alertKey, dueAlerts } from "../lib/expiry-alerts"
import { expiryEmail } from "../lib/expiry-email"

const today = "2026-12-04"
const row = (date: string, ref = "emp_1") => ({ employeeId: "emp_1", employeeName: "سارة", kind: "id" as const, ref, date })

describe("مراحل التنبيه", () => {
  it("أضيق مرحلة لا يزيد ما بقي عنها", () => {
    expect(stageOf(today, "2027-03-01")).toBeNull() // 87 يوماً
    expect(stageOf(today, "2027-02-02")).toBe(60) // 60
    expect(stageOf(today, "2027-01-03")).toBe(30) // 30
    expect(stageOf(today, "2026-12-20")).toBe(30) // 16
    expect(stageOf(today, "2026-12-11")).toBe(7) // 7
    expect(stageOf(today, "2026-12-04")).toBe(0)
    expect(stageOf(today, "2026-01-01")).toBe(0) // منتهية منذ زمن
  })
  it("لا يُعاد ما أُرسل، وتجديد الوثيقة يبدأ مراحلها من جديد", () => {
    const sent = new Set([alertKey(row("2026-12-20"), 30)])
    expect(dueAlerts([row("2026-12-20")], today, sent)).toHaveLength(0)
    expect(dueAlerts([row("2026-12-11")], today, sent)).toEqual([{ ...row("2026-12-11"), stage: 7 }])
    expect(dueAlerts([row("2027-01-20")], today, sent)[0].stage).toBe(60)
  })
  it("فات الـcron أياماً: تُرسل المرحلة المستحقة وحدها", () => {
    const due = dueAlerts([row("2026-12-06")], today, new Set())
    expect(due.map((d) => d.stage)).toEqual([7])
  })
})

describe("قالب البريد", () => {
  it("عربي من اليمين، والنصوص معقّمة، والتواريخ معزولة", () => {
    const m = expiryEmail({
      rows: [{ ...row("2026-12-01"), employeeName: "<b>x</b>" }, { ...row("2026-12-24", "doc_1"), kind: "document", title: "رخصة" }],
      today,
      origin: "https://hr.example",
    })
    expect(m.subject).toContain("(2)")
    expect(m.html).toContain('dir="rtl"')
    expect(m.html).not.toContain("<b>x</b>")
    expect(m.html).toContain("&lt;b&gt;x&lt;/b&gt;")
    expect(m.html).toContain("منتهٍ")
    expect(m.html).toContain("رخصة")
    expect(m.html).toContain('<bdi dir="ltr" style="unicode-bidi:isolate">2026/12/24</bdi>')
    expect(m.html).toContain("https://hr.example/")
    expect(m.text).toContain("بعد 20 يوماً")
    expect(expiryEmail({ rows: [row("2026-12-11")], today }).text).toContain("بعد 7 أيام")
    expect(expiryEmail({ rows: [row("2026-12-05")], today }).text).toContain("· بعد يوم\n")
  })
})
