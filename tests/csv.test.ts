import { describe, expect, it } from "vitest"
import { parseCsv, toCsv } from "@/lib/csv"

describe("CSV", () => {
  it("يكتب ويقرأ القيم المقتبسة والعربية", () => {
    const rows = [["الاسم", "ملاحظة"], ["أحمد", 'قال "مرحبا", ثم مضى'], ["سارة", "سطر\nثانٍ"]]
    expect(parseCsv(toCsv(rows))).toEqual(rows)
  })
  it("يتجاهل الأسطر الفارغة وBOM", () => {
    expect(parseCsv("﻿a,b\r\n\r\n1,2\r\n")).toEqual([["a", "b"], ["1", "2"]])
  })
  it("يُبطل المعادلات ويُبقي أرقام الهاتف", () => {
    const out = toCsv([["=1+1", "@SUM(A1)", "-2+3+cmd|x", "+966 50 123 4567", "-12.5", -3, "نص"]])
    expect(out.slice(1)).toBe("'=1+1,'@SUM(A1),'-2+3+cmd|x,+966 50 123 4567,-12.5,-3,نص")
  })
})
