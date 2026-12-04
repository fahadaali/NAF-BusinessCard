// دوال ألوانٍ صافية لبيانات البطاقة (ألوان الفئة ‎#RRGGBB‎) — لا لرموز الواجهة.
// الاستيراد إليها نسبيّ في وحدات المحفظة لأنها تُحزم مع worker.ts.

/** نصوع اللون النسبي (WCAG) من ‎#RRGGBB‎. */
export function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  if (!m) return 1
  const [r, g, b] = m.slice(1).map((h) => {
    const c = parseInt(h, 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** خلفية داكنة تحتاج النسخة البيضاء من الشعار. */
export const isDark = (hex: string) => luminance(hex) < 0.4
