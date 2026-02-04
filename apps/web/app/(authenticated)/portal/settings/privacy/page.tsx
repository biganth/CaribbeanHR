import { getPrivacySettings } from "@/features/self-service/actions/privacy-settings";
import { PrivacySettings } from "@/features/self-service/components/privacy-settings";

export default async function PortalPrivacySettingsPage() {
  const result = await getPrivacySettings({});

  if (!result.success || !result.data) {
    return (
      <div className="p-6">
        <div className="rounded-lg border border-destructive p-6 text-center">
          <p className="text-destructive">
            {result.success === false
              ? result.error
              : "Unable to load privacy settings."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Privacy Settings</h1>
        <p className="text-muted-foreground">
          Manage what information is visible in the employee directory
        </p>
      </div>
      <PrivacySettings settings={result.data} />
    </div>
  );
}
