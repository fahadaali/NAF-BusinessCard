import {
  Ban,
  CircleCheck,
  CircleSlash,
  CircleX,
  Clock,
  FilePen,
  Lock,
  type LucideIcon,
} from "lucide-react"

import { Badge, type BadgeProps } from "@/components/ui/badge"
import { T } from "@/lib/terms"

type Variant = NonNullable<BadgeProps["variant"]>

// الحالة أيقونةٌ ونصّ ولون معاً — لا تُبلَّغ باللون وحده.
const STATUS: Record<string, { label: string; Icon: LucideIcon; variant: Variant }> = {
  pending: { label: T.status.pending, Icon: Clock, variant: "warning" },
  review: { label: T.status.pending, Icon: Clock, variant: "warning" },
  approved: { label: T.status.approved, Icon: CircleCheck, variant: "success" },
  rejected: { label: T.status.rejected, Icon: CircleX, variant: "destructive" },
  cancelled: { label: T.status.cancelled, Icon: Ban, variant: "default" },
  draft: { label: T.status.draft, Icon: FilePen, variant: "default" },
  closed: { label: T.status.closed, Icon: Lock, variant: "default" },
  active: { label: T.status.active, Icon: CircleCheck, variant: "success" },
  suspended: { label: T.status.disabled, Icon: CircleSlash, variant: "default" },
  terminated: { label: T.status.terminated, Icon: CircleSlash, variant: "default" },
}

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS[status] ?? STATUS.pending
  const { Icon } = s
  return (
    <Badge variant={s.variant}>
      <Icon aria-hidden="true" />
      {s.label}
    </Badge>
  )
}
