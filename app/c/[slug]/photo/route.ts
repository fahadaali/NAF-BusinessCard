import { cardBySlug } from "@/lib/card-server"
import { getEnv } from "@/lib/db"

/** صورة الموظف على بطاقته العامة — عامة لأن البطاقة تُشارك خارج ناف. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const found = await cardBySlug(decodeURIComponent(slug))
  if (!found?.employee.photoKey) return new Response(null, { status: 404 })
  const object = await getEnv().FILES.get(found.employee.photoKey)
  if (!object) return new Response(null, { status: 404 })
  return new Response(object.body, {
    headers: {
      "content-type": object.httpMetadata?.contentType ?? "image/jpeg",
      "cache-control": "public, max-age=300",
    },
  })
}
