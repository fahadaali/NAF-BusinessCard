/** رابطٌ لاتيني قصير من اسم إنجليزي: "Ahmed Al-Harbi" → "ahmed-al-harbi". */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
}
