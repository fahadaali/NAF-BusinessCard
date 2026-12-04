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
})
