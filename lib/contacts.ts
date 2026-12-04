import "server-only"
import { desc, eq } from "drizzle-orm"

import { getDb, schema } from "@/lib/db"

/** جهات الاتصال المجمّعة: لموظف، أو للجميع مع اسم من جمعها. */
export async function contactsOf(employeeId: string | null) {
  const q = getDb()
    .select({ c: schema.collectedContacts, owner: schema.employees.nameAr })
    .from(schema.collectedContacts)
    .innerJoin(schema.employees, eq(schema.employees.id, schema.collectedContacts.employeeId))
    .orderBy(desc(schema.collectedContacts.createdAt))
  return employeeId ? q.where(eq(schema.collectedContacts.employeeId, employeeId)) : q
}
