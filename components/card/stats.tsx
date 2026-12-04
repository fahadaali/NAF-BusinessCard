import Link from "next/link"

import { cn } from "@/lib/utils"
import { formatNumber } from "@/lib/format"
import { SCAN_KINDS, STAT_RANGES, type ScanKind, type StatRange } from "@/lib/card-server"
import { T } from "@/lib/terms"

const S = T.card.stats

/** أعداد الأحداث خلال 7 أو 30 أو 90 يوماً، مع روابط تبديل المدة. */
export function CardStats({ stats, range, basePath }: { stats: Record<ScanKind, number>; range: StatRange; basePath: string }) {
  return (
    <div className="flex flex-col gap-4">
      <nav aria-label={S.title} className="flex flex-wrap gap-2">
        {STAT_RANGES.map((r) => (
          <Link
            key={r}
            href={`${basePath}?range=${r}`}
            aria-current={r === range ? "true" : undefined}
            className={cn(
              "rounded-md border border-border px-3 h-8 inline-flex items-center text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              r === range ? "bg-primary text-primary-foreground border-primary" : "bg-card hover:bg-muted",
            )}
          >
            {S.range(formatNumber(r))}
          </Link>
        ))}
      </nav>
      <dl className="grid gap-3 sm:grid-cols-3">
        {SCAN_KINDS.map((k) => (
          <div key={k} className="rounded-lg border border-border bg-card p-4">
            <dt className="text-sm text-muted-foreground">{S[k]}</dt>
            <dd className="text-2xl font-bold tabular-nums">
              <bdi>{formatNumber(stats[k])}</bdi>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
