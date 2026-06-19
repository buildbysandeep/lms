export const API_URL =
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:4000";

export type PlatformStatus = {
  maintenance: {
    enabled: boolean;
    enforced: boolean;
    message: string;
  };
  siteName: string;
  supportEmail: string;
};

export async function fetchPlatformStatus(): Promise<PlatformStatus | null> {
  try {
    const res = await fetch(`${API_URL}/api/public/platform-status`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as PlatformStatus;
  } catch {
    return null;
  }
}

export function isMaintenanceEnforced(status: PlatformStatus | null): boolean {
  return Boolean(status?.maintenance?.enforced);
}
