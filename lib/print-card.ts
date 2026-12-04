// بطاقة العمل البلاستيكية للطباعة — مقاس CR80 (85.6 × 53.98 ملم) مع هامش قصّ 3 ملم.
//
// قيم حرفية عن قصد: الوثيقة تُفتح في نافذتها وتُرسل إلى طابعة بطاقات أو مطبعة،
// فلا تقرأ رموز المظهر وتبقى فاتحة مهما كان وضع القارئ — استثناء الطباعة في
// CLAUDE.md §1. ألوان الوجه الأمامي ألوان فئة البطاقة، وهي بيانات المحفظة نفسها
// فتتطابق البطاقتان. لا تتسرب هذه القيم إلى الواجهة.

import { escapeHtml } from "@/lib/letters"
import { formatPhone } from "@/lib/format"
import type { PublicCard } from "@/lib/card"
import { T } from "@/lib/terms"

export type PrintSides = 1 | 2

export const CR80 = { width: 85.6, height: 53.98, bleed: 3, safe: 3 }

export interface PrintCardInput {
  card: PublicCard
  url: string
  qrSvg: string
  bg: string
  fg: string
}

/** نصوع اللون النسبي (WCAG) من ‎#RRGGBB‎ — لاختيار نسخة الشعار. */
export function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  if (!m) return 1
  const [r, g, b] = m.slice(1).map((h) => {
    const c = parseInt(h, 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** على خلفية داكنة تُستعمل النسخة البيضاء من الشعار. */
export function logoFor(bg: string, origin: string): string {
  return `${origin}/brand/${luminance(bg) < 0.4 ? "naf-logo-dark.svg" : "naf-logo.svg"}`
}

const P = T.card.print

function contacts(c: PublicCard): string {
  const rows = [
    c.workPhone ? `<div><span>${escapeHtml(P.workPhone)}</span><bdi dir="ltr">${escapeHtml(formatPhone(c.workPhone))}</bdi></div>` : "",
    c.mobile ? `<div><span>${escapeHtml(P.mobile)}</span><bdi dir="ltr">${escapeHtml(formatPhone(c.mobile))}</bdi></div>` : "",
    `<div><span>${escapeHtml(P.email)}</span><bdi dir="ltr">${escapeHtml(c.email)}</bdi></div>`,
  ]
  return `<div class="contacts">${rows.join("")}</div>`
}

function identity(c: PublicCard): string {
  return `<div class="identity">
    <div class="name">${escapeHtml(c.nameAr)}</div>
    ${c.nameEn ? `<div class="name-en" lang="en" dir="ltr">${escapeHtml(c.nameEn)}</div>` : ""}
    ${c.titleAr ? `<div class="title">${escapeHtml(c.titleAr)}</div>` : ""}
    ${c.departmentAr ? `<div class="dept">${escapeHtml(c.departmentAr)}</div>` : ""}
  </div>`
}

function qr(svg: string): string {
  return svg.replace('fill="currentColor"', 'fill="#000000"')
}

/** الصفحات بالترتيب: لكل موظف وجهه الأمامي ثم الخلفي إن كانت البطاقة بوجهين. */
export function printCardsDocument(input: { cards: PrintCardInput[]; sides: PrintSides; origin: string }): string {
  const { width, height, bleed, safe } = CR80
  const pw = width + bleed * 2
  const ph = height + bleed * 2
  const inset = bleed + safe

  const pages = input.cards
    .map(({ card, url, qrSvg, bg, fg }) => {
      const logo = logoFor(bg, input.origin)
      if (input.sides === 1) {
        return `<section class="page front single" style="background:${bg};color:${fg}">
  <div class="row top">${identity(card)}<img class="logo" src="${escapeHtml(logo)}" alt=""></div>
  <div class="row">${contacts(card)}<div class="qr small">${qr(qrSvg)}</div></div>
</section>`
      }
      return `<section class="page front" style="background:${bg};color:${fg}">
  <img class="logo" src="${escapeHtml(logo)}" alt="">
  ${identity(card)}
</section>
<section class="page back">
  <div class="row">${contacts(card)}<div class="qr">${qr(qrSvg)}</div></div>
  <div class="url"><bdi dir="ltr">${escapeHtml(url.replace(/^https?:\/\//, ""))}</bdi></div>
</section>`
    })
    .join("\n")

  const font = (w: number, s: string, range: string) =>
    `@font-face { font-family: "IBM Plex Sans Arabic"; font-weight: ${w}; src: url("${input.origin}/fonts/ibm-plex-sans-arabic-${s}-${w}-normal.woff2") format("woff2"); unicode-range: ${range}; }`
  const AR = "U+0600-06FF, U+0750-077F, U+08A0-08FF, U+200C-200E, U+FB50-FDFF, U+FE70-FEFC"
  const LAT = "U+0000-00FF, U+2010-205F, U+20AC"

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(P.title)}</title>
<style>
  /* قيم حرفية عن قصد — انظر رأس lib/print-card.ts */
  ${font(400, "arabic", AR)}
  ${font(700, "arabic", AR)}
  ${font(400, "latin", LAT)}
  ${font(700, "latin", LAT)}
  @page { size: ${pw}mm ${ph}mm; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; background: #e9ecef; }
  body { font-family: "IBM Plex Sans Arabic", sans-serif; line-height: 1.5; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { position: relative; width: ${pw}mm; height: ${ph}mm; padding: ${inset}mm; overflow: hidden; background: #ffffff; color: #1a1f24; display: flex; flex-direction: column; break-after: page; margin: 6mm auto; }
  .page:last-child { break-after: auto; }
  .logo { height: 12mm; align-self: flex-start; }
  .identity { margin-block-start: auto; }
  .name { font-size: 12pt; font-weight: 700; }
  .name-en { font-size: 8pt; opacity: 0.85; text-align: end; }
  .title { font-size: 8.5pt; margin-block-start: 0.6mm; }
  .dept { font-size: 7.5pt; opacity: 0.85; }
  .row { display: flex; align-items: flex-end; justify-content: space-between; gap: 3mm; margin-block-start: auto; }
  .back .row { margin-block: auto; }
  .contacts { font-size: 7.5pt; display: grid; gap: 0.8mm; }
  .contacts span { display: block; font-size: 6pt; opacity: 0.7; }
  .qr svg { width: 26mm; height: 26mm; display: block; background: #ffffff; }
  .qr.small svg { width: 16mm; height: 16mm; }
  .single .top { align-items: flex-start; margin-block: 0; }
  .single .identity { margin: 0; }
  .single .logo { height: 10mm; }
  .single .name { font-size: 11pt; }
  .single .contacts { font-size: 6.5pt; }
  .url { font-size: 6.5pt; text-align: center; opacity: 0.7; }
  bdi { unicode-bidi: isolate; }
  /* على الشاشة فقط: خط القصّ وحدّ الأمان للمراجعة قبل الإرسال */
  .page::before, .page::after { content: ""; position: absolute; pointer-events: none; }
  .page::before { inset: ${bleed}mm; border: 0.2mm dashed #d6336c; border-radius: 3.18mm; }
  .page::after { inset: ${inset}mm; border: 0.2mm dotted #1c7ed6; }
  .actions { position: sticky; top: 0; display: flex; justify-content: center; gap: 4mm; padding: 4mm; background: #ffffff; border-block-end: 1px solid #ced4da; font-size: 11pt; }
  .actions button { font: inherit; padding: 1.5mm 6mm; border: 1px solid #1a1f24; background: #ffffff; color: #1a1f24; border-radius: 1.5mm; cursor: pointer; }
  @media print {
    html, body { background: none; }
    .actions, .page::before, .page::after { display: none; }
    .page { margin: 0; }
  }
</style>
</head>
<body>
<div class="actions">
  <span>${escapeHtml(P.summary(input.cards.length, input.sides))}</span>
  <button type="button" onclick="window.print()">${escapeHtml(T.actions.print)}</button>
</div>
${pages}
</body>
</html>`
}
