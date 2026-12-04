import {
  CalendarDays,
  Fingerprint,
  ClipboardList,
  HandCoins,
  House,
  IdCard,
  ListChecks,
  Network,
  Settings,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react"

// الأيقونات لا تعبر حدّ الخادم/العميل كمكوّنات، فتُمرَّر بأسمائها.
const ICONS: Record<string, LucideIcon> = {
  CalendarDays,
  Fingerprint,
  ClipboardList,
  HandCoins,
  House,
  IdCard,
  ListChecks,
  Network,
  Settings,
  ShieldCheck,
  Users,
}

export function iconFor(name: string): LucideIcon {
  return ICONS[name] ?? House
}
