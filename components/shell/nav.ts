import { can, type Permission, type Role } from "@/lib/auth/roles"
import { T } from "@/lib/terms"

export interface NavItem {
  href: string
  label: string
  icon: string
  permission: Permission
}

export interface NavGroup {
  label: string | null
  items: NavItem[]
}

// أسماء أيقونات Lucide — تُحلّ في nav-icons.ts. House وListChecks وSettings وShieldCheck وUsers مسجّلة بمعانيها.
// البقية مقترحة في audit/registry-proposals.md.
const GROUPS: NavGroup[] = [
  {
    label: null, // الرئيسية خارج المجموعات
    items: [{ href: "/", label: T.nav.home, icon: "House", permission: "self" }],
  },
  {
    label: T.navGroups.self,
    items: [
      { href: "/leaves", label: T.nav.leaves, icon: "CalendarDays", permission: "self" },
      { href: "/attendance", label: T.nav.attendance, icon: "Fingerprint", permission: "self" },
      { href: "/requests", label: T.nav.requests, icon: "ClipboardList", permission: "self" },
      { href: "/payslips", label: T.nav.payslips, icon: "HandCoins", permission: "self" },
      { href: "/card", label: T.nav.myCard, icon: "IdCard", permission: "self" },
    ],
  },
  {
    label: T.navGroups.people,
    items: [
      { href: "/approvals", label: T.nav.approvals, icon: "ListChecks", permission: "team.approve" },
      { href: "/employees", label: T.nav.employees, icon: "Users", permission: "team.view" }, // المدير يرى فريقه المباشر
      { href: "/departments", label: T.nav.departments, icon: "Network", permission: "employees.manage" },
    ],
  },
  {
    label: T.navGroups.operations,
    items: [
      { href: "/payroll", label: T.nav.payroll, icon: "HandCoins", permission: "payroll.manage" },
      { href: "/cards", label: T.nav.cards, icon: "IdCard", permission: "cards.manage" },
    ],
  },
  {
    label: T.navGroups.system,
    items: [
      { href: "/settings", label: T.nav.settings, icon: "Settings", permission: "settings.manage" },
      { href: "/audit", label: T.nav.auditLog, icon: "ShieldCheck", permission: "audit.view" },
    ],
  },
]

/** المجموعة الفارغة لا تظهر — naf-terms.md §٢. */
export function navFor(role: Role): NavGroup[] {
  return GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => can(role, i.permission)) })).filter(
    (g) => g.items.length > 0,
  )
}
