import "server-only"

import { getEnv } from "@/lib/db"
import { nowEpoch } from "@/lib/ids"

export const PHOTO_TYPES = ["image/png", "image/jpeg"]
export const PHOTO_MAX = 2 * 1024 * 1024

/** صورة موظف في R2. ما لا يطابق النوع والحجم يُتجاهل ويعود null. */
export async function storePhoto(employeeId: string, formData: FormData): Promise<string | null> {
  const file = formData.get("photo")
  if (!(file instanceof File) || file.size === 0) return null
  if (file.size > PHOTO_MAX || !PHOTO_TYPES.includes(file.type)) return null
  const key = `photos/${employeeId}/${nowEpoch()}`
  await getEnv().FILES.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } })
  return key
}
