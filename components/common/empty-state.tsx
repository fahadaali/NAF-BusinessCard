import * as React from "react"

/** الشاشة الفارغة دعوةٌ للعمل لا إعلانٌ عن العدم — naf-terms.md §٤. */
export function EmptyState({ text, action }: { text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 py-12 text-center text-muted-foreground">
      <p>{text}</p>
      {action}
    </div>
  )
}
