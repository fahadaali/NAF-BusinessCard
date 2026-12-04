import "server-only"
import { getDb, schema } from "@/lib/db"
import { newId } from "@/lib/ids"

/** يسجّل تعديلاً حساساً. القيم تُحفظ JSON كما هي قبل التعديل وبعده. */
export async function audit(entry: {
  actorId: string | null
  action: string
  entity: string
  entityId?: string | null
  before?: unknown
  after?: unknown
}) {
  await getDb()
    .insert(schema.auditLog)
    .values({
      id: newId("aud_"),
      actorId: entry.actorId,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId ?? null,
      before: entry.before === undefined ? null : JSON.stringify(entry.before),
      after: entry.after === undefined ? null : JSON.stringify(entry.after),
    })
}
