import { toCsv } from "@/lib/csv"
import { EMPLOYEE_COLUMNS } from "@/lib/employee-columns"

/** قالب الاستيراد: رؤوس الأعمدة وحدها. */
export async function GET() {
  return new Response(toCsv([[...EMPLOYEE_COLUMNS]]), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="employees-template.csv"',
    },
  })
}
