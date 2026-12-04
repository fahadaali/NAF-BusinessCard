// التسوية النهائية عند انتهاء الخدمة: دوال صافية تُختبر في tests/settlement.test.ts.
// المبالغ بالهللة. النصوص من نظام العمل كما وردت في «مستشار ناف»، وكل قاعدة معها سندها.
import { addDays, addYears, serviceYears, spanDays } from "./leave"

/**
 * أسباب انتهاء الخدمة، وبها يتحدد قدر المكافأة:
 * - resignation: استقالة العامل — م85 (ثلث أو ثلثان أو كاملة بحسب المدة).
 * - employer, contract_end, mutual, retirement, closure: انتهاء العلاقة — م84 كاملة.
 * - article80: فسخ صاحب العمل في إحدى حالات م80 — بلا مكافأة.
 * - article81: ترك العامل العمل في إحدى حالات م81 — يحتفظ بحقوقه كاملة.
 * - force_majeure, marriage_birth: م87 — المكافأة كاملة.
 */
export const TERMINATION_REASONS = [
  "resignation",
  "employer",
  "contract_end",
  "mutual",
  "retirement",
  "closure",
  "article80",
  "article81",
  "force_majeure",
  "marriage_birth",
] as const

export type TerminationReason = (typeof TERMINATION_REASONS)[number]

export const asTerminationReason = (v: string | null | undefined): TerminationReason | null =>
  v && (TERMINATION_REASONS as readonly string[]).includes(v) ? (v as TerminationReason) : null

/**
 * مدة الخدمة بالسنوات وكسورها، من تاريخ التعيين إلى آخر يوم عمل شاملاً.
 * م84: «ويستحق العامل مكافأة عن أجزاء السنة بنسبة ما قضاه منها في العمل».
 */
export function serviceSpan(hireDate: string, lastDay: string): number {
  if (lastDay < hireDate) return 0
  const after = addDays(lastDay, 1)
  const full = serviceYears(hireDate, after)
  const from = addYears(hireDate, full)
  if (from >= after) return full
  const yearLength = spanDays(from, addDays(addYears(hireDate, full + 1), -1))
  return full + spanDays(from, lastDay) / yearLength
}

/**
 * المكافأة كاملة — م84: «أجر نصف شهر عن كل سنة من السنوات الخمس الأولى، وأجر شهر
 * عن كل سنة من السنوات التالية، ويتخذ الأجر الأخير أساساً لحساب المكافأة».
 */
export function fullAward(years: number, monthlyWage: number): number {
  const first = Math.min(years, 5)
  const rest = Math.max(years - 5, 0)
  return Math.round(monthlyWage * (first / 2 + rest))
}

/**
 * نسبة المستحق من المكافأة بحسب السبب. م85 للاستقالة: لا شيء دون سنتين، وثلثها
 * من سنتين إلى خمس، وثلثاها فوق خمس ودون عشر، وكاملة في عشر فأكثر.
 */
export function awardShare(reason: TerminationReason, years: number): number {
  if (reason === "article80") return 0
  if (reason !== "resignation") return 1
  if (years < 2) return 0
  if (years <= 5) return 1 / 3
  if (years < 10) return 2 / 3
  return 1
}

export function endOfServiceAward(input: {
  hireDate: string
  lastDay: string
  reason: TerminationReason
  monthlyWage: number
}): { years: number; full: number; share: number; amount: number } {
  const years = serviceSpan(input.hireDate, input.lastDay)
  const full = fullAward(years, input.monthlyWage)
  const share = awardShare(input.reason, years)
  return { years, full, share, amount: Math.round(full * share) }
}

/**
 * بدل الإجازة السنوية غير المستعملة — م111: «للعامل الحق في الحصول على أجرة عن
 * أيام الإجازة المستحقة إذا ترك العمل قبل استعماله لها، وذلك بالنسبة إلى المدة
 * التي لم يحصل على إجازته عنها». أجر اليوم = الأجر الشهري ÷ 30 (م2: الشهر ثلاثون يوماً).
 */
export function leaveEncashment(days: number, monthlyWage: number): number {
  return days > 0 ? Math.round((days * monthlyWage) / 30) : 0
}
