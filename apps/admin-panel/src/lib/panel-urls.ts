/** Public student panel origin for cross-panel links (admin → student). */
export const STUDENT_PANEL_URL = (
  process.env.NEXT_PUBLIC_STUDENT_WEB_ORIGIN ?? "http://localhost:3003"
).replace(/\/$/, "");

export function instructorProfileUrl(slug: string) {
  return `${STUDENT_PANEL_URL}/instructors/${slug}`;
}
