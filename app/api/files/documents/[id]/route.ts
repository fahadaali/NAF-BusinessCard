import { eq } from "drizzle-orm"

import { can } from "@/lib/auth/roles"
import { getCurrentUser } from "@/lib/auth/session"
import { getDb, getEnv, schema } from "@/lib/db"

/** تنزيل مستند موظف: للموارد البشرية، وللموظف نفسه. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getCurrentUser()
  if (!user) return new Response(null, { status: 401 })

  const doc = await getDb().query.employeeDocuments.findFirst({ where: eq(schema.employeeDocuments.id, id) })
  if (!doc) return new Response(null, { status: 404 })
  if (doc.employeeId !== user.employee.id && !can(user.role, "employees.manage")) {
    return new Response(null, { status: 403 })
  }

  const object = await getEnv().FILES.get(doc.fileKey)
  if (!object) return new Response(null, { status: 404 })
  const filename = object.customMetadata?.filename ?? encodeURIComponent(doc.title)
  return new Response(object.body, {
    headers: {
      "content-type": object.httpMetadata?.contentType ?? "application/octet-stream",
      "content-disposition": `attachment; filename*=UTF-8''${filename}`,
      "cache-control": "private, no-store",
    },
  })
}
