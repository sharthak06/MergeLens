import { requireAuth } from "@/features/auth/actions";
import { DashboardHeader } from "@/features/dashboard/components/dashboard-header";
import { SettingsContent } from "@/features/dashboard/components/settings-content";
import { getProPlanPrice } from "@/features/billing/server/plan-price";
import { getUserSettings } from "@/features/settings/server/get-settings";

export default async function DashboardSettingsPage() {
    const session = await requireAuth();
    const [settings, planPrice] = await Promise.all([
      getUserSettings(session.user.id),
      getProPlanPrice(),
    ]);
  
    return (
      <>
        <DashboardHeader
          title="Settings"
          description="Manage your profile and subscription."
        />
        <SettingsContent
          profile={settings.profile}
          subscription={settings.subscription}
          usage={settings.usage}
          planPrice={planPrice}
        />
      </>
    );
  }
  