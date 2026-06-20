/**
 * Platform feature flags backed by the PlatformSetting table.
 *
 * Admins toggle these from the dashboard (Settings → Media). Values are cached
 * briefly to avoid a DB hit on every upload. A feature only runs when BOTH the
 * admin toggle is on AND the underlying integration is actually configured via
 * env — so flipping a toggle on without credentials is a safe no-op.
 */
import { prisma } from "./prisma.js";

type BoolFlag = boolean;

const CACHE_TTL_MS = 30_000;
let cache: { value: Record<string, unknown>; at: number } | null = null;

async function loadSettings(): Promise<Record<string, unknown>> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.value;
  const rows = await prisma.platformSetting.findMany();
  const map: Record<string, unknown> = {};
  for (const r of rows) map[r.key] = r.value;
  cache = { value: map, at: Date.now() };
  return map;
}

/** Clear the cache (call after an admin settings update). */
export function invalidatePlatformSettingsCache() {
  cache = null;
}

async function getBool(key: string, fallback: boolean): Promise<BoolFlag> {
  const map = await loadSettings();
  const category = key.split(".")[0];
  const legacyKey = category ? `${category}.${key}` : null;
  const v = map[key] ?? (legacyKey ? map[legacyKey] : undefined);
  if (typeof v === "boolean") return v;
  if (v === "true") return true;
  if (v === "false") return false;
  return fallback;
}

/** Whether admins have enabled Cloudflare Stream transcoding. Default: OFF. */
export async function isStreamEnabledSetting(): Promise<boolean> {
  return getBool("media.useStream", false);
}

/** Whether admins have enabled antivirus scanning of uploads. Default: OFF. */
export async function isAvScanEnabledSetting(): Promise<boolean> {
  return getBool("media.useAvScan", false);
}

/** Whether admins have toggled maintenance mode on. Default: OFF. */
export async function isMaintenanceModeEnabled(): Promise<boolean> {
  return getBool("general.maintenanceMode", false);
}

export type PlatformSeoSettings = {
  courseTitleTemplate: string;
  defaultDescription: string;
  siteName: string;
};

const DEFAULT_COURSE_TITLE_TEMPLATE = "{course_title} | Excilling Education";
const DEFAULT_META_DESCRIPTION =
  "Join a global community of learners. Earn certificates. Build careers. Learn at your own pace.";

export async function getPlatformSeoSettings(): Promise<PlatformSeoSettings> {
  const [courseTitleTemplate, defaultDescription, siteName] = await Promise.all([
    getGeneralSetting("seo.titleTemplate", DEFAULT_COURSE_TITLE_TEMPLATE),
    getGeneralSetting("seo.description", DEFAULT_META_DESCRIPTION),
    getGeneralSetting("general.siteName", "Excilling LMS"),
  ]);
  return { courseTitleTemplate, defaultDescription, siteName };
}

export async function getGeneralSetting(key: string, fallback: string): Promise<string> {
  const map = await loadSettings();
  const category = key.split(".")[0];
  const legacyKey = category ? `${category}.${key}` : null;
  const v = map[key] ?? (legacyKey ? map[legacyKey] : undefined);
  if (typeof v === "string") return v;
  if (v != null) return String(v);
  return fallback;
}
