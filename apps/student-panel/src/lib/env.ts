export const API_URL =
  process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export const AUTH_COOKIE = "lms_student_token";

/** Public site origin, used for canonical URLs, robots.txt and sitemap.xml. */
export const SITE_URL = (
  process.env.SITE_URL ??
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.STUDENT_WEB_ORIGIN ??
  "http://localhost:3003"
).replace(/\/$/, "");
