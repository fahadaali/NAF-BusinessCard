// CSV بترميز UTF-8 مع BOM حتى يفتحه Excel بالعربية سليماً.

export function toCsv(rows: (string | number | null | undefined)[][]): string {
  const cell = (v: string | number | null | undefined) => {
    // نصٌّ يبدأ بـ = أو @ — أو بـ + أو - ثم غير رقم هاتف — يُنفَّذ معادلةً في Excel: يُسبق بفاصلة عليا.
    // رقم الهاتف «+966 50…» والأرقام نفسها تبقى كما هي.
    const raw = v == null ? "" : String(v)
    const formula = /^[=@\t\r]/.test(raw) || (/^[+-]/.test(raw) && !/^[+-][\d\s().-]*$/.test(raw))
    const s = typeof v === "string" && formula ? `'${raw}` : raw
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n")
}

/** يقرأ CSV بعلامات اقتباس وفواصل أسطر داخل الخلايا. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "")
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ",") {
      row.push(cell)
      cell = ""
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ""
    } else cell += ch
  }
  if (cell !== "" || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""))
}
