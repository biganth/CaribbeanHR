import { listPendingChangeRequests } from "@/features/self-service/actions/change-requests";
import { ChangeRequestInbox } from "@/features/self-service/components/change-request-inbox";

interface PageProps {
  searchParams: Promise<{ status?: string }>;
}

export default async function ChangeRequestsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const status = (params.status as "pending" | "approved" | "denied" | "cancelled") || "pending";

  const result = await listPendingChangeRequests({
    status,
    limit: 50,
    offset: 0,
  });

  if (!result.success || !result.data) {
    return (
      <div className="p-6">
        <div className="rounded-lg border border-destructive p-6 text-center">
          <p className="text-destructive">
            {result.success === false
              ? result.error
              : "Unable to load change requests."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <ChangeRequestInbox
      requests={result.data.requests}
      total={result.data.total}
      statusFilter={status}
    />
  );
}
