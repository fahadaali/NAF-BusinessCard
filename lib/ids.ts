/** معرّف عشوائي قصير قابل للفرز زمنياً تقريباً: وقتٌ بأساس 36 ثم عشوائية. */
export function newId(prefix = ""): string {
  const time = Date.now().toString(36)
  const rand = crypto.getRandomValues(new Uint8Array(10))
  const tail = Array.from(rand, (b) => (b % 36).toString(36)).join("")
  return `${prefix}${time}${tail}`
}

/** رمز سرّي عشوائي بترميز hex. */
export function randomHex(bytes = 32): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("")
}

export function nowEpoch(): number {
  return Math.floor(Date.now() / 1000)
}
