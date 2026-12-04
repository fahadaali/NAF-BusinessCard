// JWT بـ WebCrypto: RS256 لـ Google Wallet، وES256 لـ APNs. المفاتيح PKCS#8 بصيغة PEM.

const enc = new TextEncoder()

export function b64url(data: Uint8Array | string): string {
  const bytes = typeof data === "string" ? enc.encode(data) : data
  let bin = ""
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function pkcs8(pem: string): ArrayBuffer {
  const body = pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "")
  const bin = atob(body)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out.buffer
}

export async function signJwt(
  alg: "RS256" | "ES256",
  pem: string,
  payload: Record<string, unknown>,
  header: Record<string, string> = {},
): Promise<string> {
  const algo = alg === "RS256" ? { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" } : { name: "ECDSA", namedCurve: "P-256" }
  const key = await crypto.subtle.importKey("pkcs8", pkcs8(pem), algo, false, ["sign"])
  const input = `${b64url(JSON.stringify({ alg, typ: "JWT", ...header }))}.${b64url(JSON.stringify(payload))}`
  // ECDSA في WebCrypto يعيد التوقيع بصيغة r‖s الخام، وهي صيغة JWT نفسها
  const sig = await crypto.subtle.sign(alg === "RS256" ? algo : { name: "ECDSA", hash: "SHA-256" }, key, enc.encode(input))
  return `${input}.${b64url(new Uint8Array(sig))}`
}
