import { getMyProfile } from "@/features/self-service/actions/get-my-profile";
import { getMyBalances } from "@/features/self-service/actions/get-my-balances";
import { getMyUpcomingTimeOff } from "@/features/self-service/actions/get-my-upcoming-time-off";
import { getUpcomingCelebrations } from "@/features/self-service/actions/get-upcoming-celebrations";
import { listPortalAnnouncements } from "@/features/announcements/actions/announcements";
import { PortalDashboard } from "@/features/self-service/components/portal-dashboard";

export default async function PortalDashboardPage() {
  const currentYear = new Date().getFullYear();

  const [profileResult, balancesResult, upcomingResult, celebrationsResult, announcementsResult] =
    await Promise.all([
      getMyProfile({}),
      getMyBalances({ year: currentYear }),
      getMyUpcomingTimeOff({ limit: 3 }),
      getUpcomingCelebrations({}),
      listPortalAnnouncements({ limit: 5, offset: 0 }),
    ]);

  if (!profileResult.success || !profileResult.data) {
    return (
      <div className="p-6">
        <div className="rounded-lg border border-destructive p-6 text-center">
          <p className="text-destructive">
            {profileResult.success === false
              ? profileResult.error
              : "Unable to load your profile. Please contact HR."}
          </p>
        </div>
      </div>
    );
  }

  const profile = profileResult.data;
  const employeeName = profile.preferredName ?? profile.firstName;

  const balances = balancesResult.success && balancesResult.data
    ? balancesResult.data
    : [];

  const upcomingTimeOff = upcomingResult.success && upcomingResult.data
    ? upcomingResult.data
    : [];

  const celebrations = celebrationsResult.success && celebrationsResult.data
    ? celebrationsResult.data
    : { birthdays: [], anniversaries: [] };

  const announcements = announcementsResult.success && announcementsResult.data
    ? announcementsResult.data.data
    : [];

  return (
    <PortalDashboard
      employeeName={employeeName}
      balances={balances}
      upcomingTimeOff={upcomingTimeOff}
      announcements={announcements}
      birthdays={celebrations.birthdays}
      anniversaries={celebrations.anniversaries}
    />
  );
}
