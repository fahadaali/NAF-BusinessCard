import { and, eq } from "drizzle-orm"

import { getDb, getEnv, schema } from "@/lib/db"

/** صورة الموظف على بطاقته العامة — عامة لأن البطاقة تُشارك خارج ناف. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const employee = await getDb().query.employees.findFirst({
    where: and(eq(schema.employees.cardSlug, slug), eq(schema.employees.status, "active")),
  })
  if (!employee?.photoKey) return new Response(null, { status: 404 })
  const object = await getEnv().FILES.get(employee.photoKey)
  if (!object) return new Response(null, { status: 404 })
  return new Response(object.body, {
    headers: {
      "content-type": object.httpMetadata?.contentType ?? "image/jpeg",
      "cache-control": "public, max-age=300",
    },
  })
}
