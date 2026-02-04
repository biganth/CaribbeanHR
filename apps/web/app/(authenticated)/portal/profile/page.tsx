import { getMyProfile } from "@/features/self-service/actions/get-my-profile";
import { listMyChangeRequests } from "@/features/self-service/actions/change-requests";
import { MyProfile } from "@/features/self-service/components/my-profile";

export default async function PortalProfilePage() {
  const [profileResult, requestsResult] = await Promise.all([
    getMyProfile({}),
    listMyChangeRequests({ limit: 50, offset: 0 }),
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

  const pendingRequests =
    requestsResult.success && requestsResult.data
      ? requestsResult.data.requests
      : [];

  return (
    <div className="p-6">
      <MyProfile
        employee={profileResult.data}
        pendingRequests={pendingRequests}
      />
    </div>
  );
}
