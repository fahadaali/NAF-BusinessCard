import "server-only"
import { and, count, desc, eq, gte, inArray } from "drizzle-orm"

import { getDb, getEnv, schema } from "@/lib/db"
import { newId, nowEpoch } from "@/lib/ids"
import { publicCard, type PublicCard } from "@/lib/card"

export type ScanKind = "page_open" | "vcard_download" | "wallet_add"
export const SCAN_KINDS: ScanKind[] = ["page_open", "vcard_download", "wallet_add"]
export const STAT_RANGES = [7, 30, 90] as const
export type StatRange = (typeof STAT_RANGES)[number]

export function asRange(v: string | undefined): StatRange {
  const n = Number(v)
  return (STAT_RANGES as readonly number[]).includes(n) ? (n as StatRange) : 30
}

/** فئة البطاقة: فئة الموظف، أو الافتراضية. ألوانها بيانات محفظة لا رموز واجهة. */
export async function categoryFor(categoryId: string | null) {
  const db = getDb()
  if (categoryId) {
    const c = await db.query.cardCategories.findFirst({ where: eq(schema.cardCategories.id, categoryId) })
    if (c) return c
  }
  return (await db.query.cardCategories.findFirst({ where: eq(schema.cardCategories.isDefault, 1) })) ?? null
}

export async function cardOf(employee: typeof schema.employees.$inferSelect): Promise<PublicCard | null> {
  const dept = employee.departmentId
    ? await getDb().query.departments.findFirst({ where: eq(schema.departments.id, employee.departmentId) })
    : null
  return publicCard(employee, dept ? { nameAr: dept.nameAr, nameEn: dept.nameEn ?? null } : null)
}

/** البطاقة العامة: موظف نشط وبطاقته مفعّلة، وإلا فلا شيء. */
export async function cardBySlug(slug: string) {
  const employee = await getDb().query.employees.findFirst({
    where: and(eq(schema.employees.cardSlug, slug), eq(schema.employees.status, "active"), eq(schema.employees.cardActive, 1)),
  })
  if (!employee) return null
  const card = await cardOf(employee)
  return card ? { employee, card } : null
}

/** يسجّل حدثاً على البطاقة. الدولة من ترويسة Cloudflare، ولا يُحفظ عنوان IP. */
export async function logScan(employeeId: string, kind: ScanKind, headers: Headers) {
  const country = headers.get("cf-ipcountry")
  await getDb()
    .insert(schema.scanEvents)
    .values({ id: newId("scn_"), employeeId, kind, country: country && /^[A-Z]{2}$/.test(country) ? country : null })
}

/** عدد الأحداث بأنواعها خلال المدة — لموظف أو لعدة موظفين أو للجميع. */
export async function scanStats(days: StatRange, employeeIds?: string[]): Promise<Record<ScanKind, number>> {
  const since = nowEpoch() - days * 86400
  const where = employeeIds
    ? and(gte(schema.scanEvents.createdAt, since), inArray(schema.scanEvents.employeeId, employeeIds.length ? employeeIds : [""]))
    : gte(schema.scanEvents.createdAt, since)
  const rows = await getDb()
    .select({ kind: schema.scanEvents.kind, n: count() })
    .from(schema.scanEvents)
    .where(where)
    .groupBy(schema.scanEvents.kind)
  const out: Record<ScanKind, number> = { page_open: 0, vcard_download: 0, wallet_add: 0 }
  for (const r of rows) if (r.kind in out) out[r.kind as ScanKind] = r.n
  return out
}

/** أكثر البطاقات زيارة خلال المدة — للوحة الإدارة. */
export async function topCards(days: StatRange, limit = 10) {
  const since = nowEpoch() - days * 86400
  return getDb()
    .select({ employeeId: schema.scanEvents.employeeId, name: schema.employees.nameAr, n: count() })
    .from(schema.scanEvents)
    .innerJoin(schema.employees, eq(schema.employees.id, schema.scanEvents.employeeId))
    .where(gte(schema.scanEvents.createdAt, since))
    .groupBy(schema.scanEvents.employeeId, schema.employees.nameAr)
    .orderBy(desc(count()))
    .limit(limit)
}

/**
 * أصل روابط البطاقة ورمزها: PUBLIC_ORIGIN إن ضُبط — وهو ما تستعمله المحفظة — فتشير البطاقة
 * المطبوعة والرقمية والمحفظة إلى نطاقٍ واحد، وإلا فالأصل كما وصل إليه الطلب.
 */
export function originOf(h: Headers): string {
  const configured = (getEnv() as CloudflareEnv & { PUBLIC_ORIGIN?: string }).PUBLIC_ORIGIN
  if (configured) return configured.replace(/\/+$/, "")
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost"
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")
  return `${proto}://${host}`
}
