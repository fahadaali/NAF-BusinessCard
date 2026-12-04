import { CircleCheck, Clock, FilePen, Lock, type LucideIcon } from "lucide-react"

import { Badge, type BadgeProps } from "@/components/ui/badge"
import { T } from "@/lib/terms"

type Variant = NonNullable<BadgeProps["variant"]>

// حالات المسير الأربع: أيقونة ونصّ ولون معاً
const RUN: Record<string, { Icon: LucideIcon; variant: Variant }> = {
  draft: { Icon: FilePen, variant: "default" },
  review: { Icon: Clock, variant: "warning" },
  approved: { Icon: CircleCheck, variant: "success" },
  closed: { Icon: Lock, variant: "default" },
}

export function RunStatusBadge({ status }: { status: string }) {
  const s = RUN[status] ?? RUN.draft
  const { Icon } = s
  return (
    <Badge variant={s.variant}>
      <Icon aria-hidden="true" />
      {T.payroll.status[status as keyof typeof T.payroll.status] ?? status}
    </Badge>
  )
}
