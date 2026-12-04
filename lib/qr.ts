import qrcode from "qrcode-generator"

/**
 * رمز QR بصيغة SVG. اللون currentColor فيرث لون النص حيث يُعرض — في وثيقة
 * الطباعة نصّها داكن على أبيض، وفي الواجهة لون المقدّمة.
 */
export function qrSvg(text: string, label = ""): string {
  const qr = qrcode(0, "M")
  qr.addData(text)
  qr.make()
  const count = qr.getModuleCount()
  const quiet = 4
  const size = count + quiet * 2
  let path = ""
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.isDark(r, c)) path += `M${c + quiet} ${r + quiet}h1v1h-1z`
    }
  }
  const title = label ? `<title>${label.replace(/</g, "&lt;")}</title>` : ""
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" shape-rendering="crispEdges">${title}<path d="${path}" fill="currentColor"/></svg>`
}
