import { redirect } from "next/navigation";
import { brand } from "@lms/config";
import { MaintenanceScreen } from "@/components/maintenance-screen";
import { fetchPlatformStatus, isMaintenanceEnforced } from "@/lib/maintenance";

export const dynamic = "force-dynamic";

export default async function StudentMaintenancePage() {
  const status = await fetchPlatformStatus();
  if (!isMaintenanceEnforced(status)) {
    redirect("/home");
  }

  return (
    <MaintenanceScreen
      siteName={status?.siteName ?? brand.legalName}
      supportEmail={status?.supportEmail ?? brand.contact.supportEmail}
      message={
        status?.maintenance?.message ??
        "We're performing scheduled maintenance. Please check back soon — we'll be ready for you."
      }
      panelLabel="Student platform"
    />
  );
}
