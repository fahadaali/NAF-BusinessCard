import { eq } from "drizzle-orm"

import { can } from "@/lib/auth/roles"
import { getCurrentUser } from "@/lib/auth/session"
import { getDb, getEnv, schema } from "@/lib/db"

/** المستند المؤيد لإجازة: لصاحبها، ولمديره المباشر، وللموارد البشرية. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getCurrentUser()
  if (!user) return new Response(null, { status: 401 })

  const db = getDb()
  const leave = await db.query.leaveRequests.findFirst({ where: eq(schema.leaveRequests.id, id) })
  if (!leave?.attachmentKey) return new Response(null, { status: 404 })

  let allowed = leave.employeeId === user.employee.id || can(user.role, "leaves.manage")
  if (!allowed && can(user.role, "team.view")) {
    const owner = await db.query.employees.findFirst({ where: eq(schema.employees.id, leave.employeeId) })
    allowed = owner?.managerId === user.employee.id
  }
  if (!allowed) return new Response(null, { status: 403 })

  const object = await getEnv().FILES.get(leave.attachmentKey)
  if (!object) return new Response(null, { status: 404 })
  return new Response(object.body, {
    headers: {
      "content-type": object.httpMetadata?.contentType ?? "application/octet-stream",
      "content-disposition": `attachment; filename*=UTF-8''${object.customMetadata?.filename ?? id}`,
      "cache-control": "private, no-store",
    },
  })
}
