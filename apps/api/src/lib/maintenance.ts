import { env } from "../env.js";
import {
  getGeneralSetting,
  isMaintenanceModeEnabled,
} from "./platform-settings.js";

export type MaintenanceState = {
  enabled: boolean;
  enforced: boolean;
  siteName: string;
  supportEmail: string;
  message: string;
};

const DEFAULT_MESSAGE =
  "We're performing scheduled maintenance to improve your learning experience. Please check back shortly — we'll be ready for you soon.";

/** True when the Host header points at local development. */
export function isLocalHost(host?: string | null): boolean {
  if (!host) return false;
  const h = host.split(":")[0]?.toLowerCase() ?? "";
  return h === "localhost" || h === "127.0.0.1" || h === "[::1]";
}

/**
 * Maintenance is enforced only when BOTH are true:
 * 1. Admin maintenance toggle is ON
 * 2. API runs with NODE_ENV=production
 *
 * Localhost is never blocked so you can develop and fix issues while the flag is on.
 */
export async function getMaintenanceState(host?: string | null): Promise<MaintenanceState> {
  const [enabled, siteName, supportEmail] = await Promise.all([
    isMaintenanceModeEnabled(),
    getGeneralSetting("general.siteName", "Excilling LMS"),
    getGeneralSetting("general.supportEmail", "support@excilling.lms"),
  ]);

  const enforced =
    enabled && env.NODE_ENV === "production" && !isLocalHost(host);

  return {
    enabled,
    enforced,
    siteName,
    supportEmail,
    message: DEFAULT_MESSAGE,
  };
}

/** Paths that stay reachable while maintenance is enforced (admin ops, health, status). */
export function isMaintenanceExemptPath(pathname: string): boolean {
  const path = pathname.split("?")[0] ?? pathname;
  if (path === "/health" || path.startsWith("/health/")) return true;
  if (path.startsWith("/api/admin")) return true;
  if (path.startsWith("/api/auth")) return true;
  if (path === "/api/public/platform-status") return true;
  if (path === "/api/public/seo") return true;
  if (path.startsWith("/api/payments")) return true;
  if (path.startsWith("/api/media/stream")) return true;
  return false;
}

export function isStudentOrTeacherApiPath(pathname: string): boolean {
  const path = pathname.split("?")[0] ?? pathname;
  return path.startsWith("/api/student") || path.startsWith("/api/teacher");
}
