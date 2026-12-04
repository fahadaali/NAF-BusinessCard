// قواعد المسير الشهري: دوال صافية تُختبر في tests/payroll.test.ts.
// المبالغ كلها بالهللة (أعداد صحيحة) حتى لا تتراكم كسور الريال.
import { addDays } from "./leave"

export type GosiClass = "saudi_old" | "saudi_new" | "non_saudi" | "exempt"
export const GOSI_CLASSES: GosiClass[] = ["saudi_old", "saudi_new", "non_saudi", "exempt"]

export interface GosiBranch {
  employee: number // نسبة مئوية
  employer: number
}

export interface GosiRates {
  /** الحد الأعلى للأجر الخاضع للاشتراك بالريال — نظام التأمينات الاجتماعية م8/2 */
  cap: number
  classes: Record<Exclude<GosiClass, "exempt">, { pension: GosiBranch; hazards: GosiBranch; saned: GosiBranch }>
}

/** القيم المبذورة. مصدرها في audit/registry-proposals.md وفي صفحة الإعداد، وتراجعها ناف. */
export const DEFAULT_GOSI: GosiRates = {
  cap: 45_000,
  classes: {
    // نظام التأمينات الاجتماعية 1421هـ م18: المعاشات 9% و9%
    saudi_old: { pension: { employee: 9, employer: 9 }, hazards: { employee: 0, employer: 2 }, saned: { employee: 1, employer: 1 } },
    // نظام التأمينات الاجتماعية (م/273) م15 وم29 وم44
    saudi_new: { pension: { employee: 11, employer: 11 }, hazards: { employee: 0, employer: 2 }, saned: { employee: 1, employer: 1 } },
    non_saudi: { pension: { employee: 0, employer: 0 }, hazards: { employee: 0, employer: 2 }, saned: { employee: 0, employer: 0 } },
  },
}

/** أيام الشهر الميلادي. */
export function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number)
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

export function monthRange(month: string): { start: string; end: string } {
  return { start: `${month}-01`, end: `${month}-${String(daysInMonth(month)).padStart(2, "0")}` }
}

/**
 * الأيام المستحقة في الشهر على أساس شهرٍ من ثلاثين يوماً (قرار ناف: أجر اليوم
 * = الراتب الشهري ÷ 30). الشهر الكامل ثلاثون؛ ومن عُيّن أو انتهت خدمته في أثنائه
 * يُحسب له ما خدمه منه.
 */
export function paidDays(month: string, hireDate: string | null, lastDay: string | null = null): number {
  const { start, end } = monthRange(month)
  const from = hireDate && hireDate > start ? hireDate : start
  const to = lastDay && lastDay < end ? lastDay : end
  if (from > to) return 0
  if (from === start && to === end) return 30
  // ما خدمه من أيام الشهر الفعلية منسوباً إلى ثلاثين، فيتساوى من عُيّن في اليوم نفسه من شهرٍ طويل أو قصير
  const length = Number(end.slice(8))
  const served = Number(to.slice(8)) - Number(from.slice(8)) + 1
  return Math.round((served / length) * 30)
}

export interface Salary {
  basic: number
  housing: number
  transport: number
  other: number
}

export const grossOf = (s: Salary) => s.basic + s.housing + s.transport + s.other

/** أجر اليوم بالهللة: الراتب الشهري كاملاً ÷ 30. */
export const dailyRate = (s: Salary) => grossOf(s) / 30

/**
 * اشتراكات التأمينات. الأجر الخاضع: الأساسي وبدل السكن النقدي (اللائحة التنفيذية م17)
 * حتى الحد الأعلى (النظام م8/2)، قبل أي استقطاع (اللائحة م20/1)، وبعدد أيام الخدمة
 * في شهر الدخول (اللائحة م20/2).
 */
export function gosi(s: Salary, cls: GosiClass | null, rates: GosiRates, serviceRatio = 1) {
  const capHalalas = rates.cap * 100
  const base = Math.round(Math.min(s.basic + s.housing, capHalalas) * serviceRatio)
  if (!cls || cls === "exempt") return { base, employee: 0, employer: 0, lines: [] as GosiLine[] }
  const c = rates.classes[cls]
  const lines: GosiLine[] = (["pension", "saned", "hazards"] as const).map((branch) => ({
    branch,
    employee: Math.round((base * c[branch].employee) / 100),
    employer: Math.round((base * c[branch].employer) / 100),
  }))
  return {
    base,
    employee: lines.reduce((a, l) => a + l.employee, 0),
    employer: lines.reduce((a, l) => a + l.employer, 0),
    lines,
  }
}

export interface GosiLine {
  branch: "pension" | "saned" | "hazards"
  employee: number
  employer: number
}

/** أيام إجازةٍ تقع داخل الشهر. */
export function daysWithin(startDate: string, endDate: string, month: string): number {
  const { start, end } = monthRange(month)
  const a = startDate > start ? startDate : start
  const b = endDate < end ? endDate : end
  if (a > b) return 0
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000) + 1
}

/**
 * ما يُقتطع من أجر إجازةٍ مرضية في الشهر. الأدوار محفوظة على الإجازة وقت
 * اعتمادها (كامل، ثم ثلاثة أرباع، ثم بلا أجر — نظام العمل م117) وتُوزَّع
 * على أيامها بالترتيب من أولها.
 */
export function sickUnpaidDays(
  leave: { startDate: string; days: number; payTiers: { full: number; threeQuarter: number; unpaid: number; beyond?: number } },
  month: string,
): number {
  const { start, end } = monthRange(month)
  let quarters = 0 // أرباع الأيام غير المدفوعة
  for (let i = 0; i < leave.days; i++) {
    const d = addDays(leave.startDate, i)
    if (d < start || d > end) continue
    const t = leave.payTiers
    if (i < t.full) continue
    if (i < t.full + t.threeQuarter) quarters += 1
    else quarters += 4
  }
  return quarters / 4
}

export interface ItemInput {
  salary: Salary
  hireDate: string | null
  /** آخر يوم عمل لمن انتهت خدمته */
  lastDay?: string | null
  gosiClass: GosiClass | null
  absentDays: number
  unpaidLeaveDays: number
  lateMinutes: number
  shiftMinutes: number
  additions: number
  deductions: number
  /** التسوية النهائية في شهر انتهاء الخدمة */
  eosAward?: number
  leaveEncashment?: number
}

export interface ItemResult {
  basic: number
  housing: number
  transport: number
  otherAllowances: number
  paidDays: number
  absenceDeduction: number
  lateDeduction: number
  unpaidLeaveDeduction: number
  gosiEmployee: number
  gosiEmployer: number
  gosiBase: number
  eosAward: number
  leaveEncashment: number
  net: number
}

/** بندٌ واحد في المسير. الخصومات المقترحة تُراجع في المسودة قبل الاعتماد. */
export function computeItem(input: ItemInput, month: string, rates: GosiRates): ItemResult {
  const days = paidDays(month, input.hireDate, input.lastDay ?? null)
  const ratio = days / 30
  const part = (v: number) => Math.round(v * ratio)
  const daily = dailyRate(input.salary)
  const g = gosi(input.salary, input.gosiClass, rates, ratio)
  const result = {
    basic: part(input.salary.basic),
    housing: part(input.salary.housing),
    transport: part(input.salary.transport),
    otherAllowances: part(input.salary.other),
    paidDays: days,
    absenceDeduction: Math.round(input.absentDays * daily),
    lateDeduction: input.shiftMinutes > 0 ? Math.round((input.lateMinutes * daily) / input.shiftMinutes) : 0,
    unpaidLeaveDeduction: Math.round(input.unpaidLeaveDays * daily),
    gosiEmployee: g.employee,
    gosiEmployer: g.employer,
    gosiBase: g.base,
    eosAward: input.eosAward ?? 0,
    leaveEncashment: input.leaveEncashment ?? 0,
    net: 0,
  }
  result.net = netOf({ ...result, additions: input.additions, deductions: input.deductions })
  return result
}

export function netOf(i: {
  basic: number
  housing: number
  transport: number
  otherAllowances: number
  additions: number
  deductions: number
  absenceDeduction: number
  lateDeduction: number
  unpaidLeaveDeduction: number
  gosiEmployee: number
  eosAward: number
  leaveEncashment: number
}): number {
  return (
    i.basic + i.housing + i.transport + i.otherAllowances + i.additions + i.eosAward + i.leaveEncashment -
    i.deductions - i.absenceDeduction - i.lateDeduction - i.unpaidLeaveDeduction - i.gosiEmployee
  )
}

/** مسار المسير: مسودة ← مراجعة ← معتمد ← مقفل. */
export type RunStatus = "draft" | "review" | "approved" | "closed"

/** انتقالات المسير المسموحة: إلى الأمام خطوةً، أو من المراجعة إلى المسودة. */
export const RUN_MOVES: Record<RunStatus, readonly RunStatus[]> = {
  draft: ["review"],
  review: ["approved", "draft"],
  approved: ["closed"],
  closed: [],
}
