import type { DayRow } from "@/lib/attendance-report"

// منطق اللوحة الصافي — بلا قاعدة بيانات، فيُختبر.

export type TeamBucket = "present" | "late" | "absent" | "onLeave" | "notYet" | "off"
export const TEAM_BUCKETS: TeamBucket[] = ["present", "late", "absent", "onLeave", "notYet", "off"]

/** يوزّع تقرير اليوم على خانات: المتأخر حاضرٌ تأخّر، ومن لم يُحكم عليه بعد «لم يسجّل بعد». */
export function teamBuckets(rows: DayRow[]): Record<TeamBucket, number> {
  const out: Record<TeamBucket, number> = { present: 0, late: 0, absent: 0, onLeave: 0, notYet: 0, off: 0 }
  for (const r of rows) {
    if (r.status === null) out.notYet++
    else if (r.status === "present") out[r.record && r.record.lateMinutes > 0 ? "late" : "present"]++
    else if (r.status === "absent") out.absent++
    else if (r.status === "leave") out.onLeave++
    else out.off++
  }
  return out
}
