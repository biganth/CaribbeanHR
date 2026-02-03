import { listRequests } from "@/features/time-off/actions/list-requests";
import { listPolicies } from "@/features/time-off/actions/list-policies";
import { fetchReferenceData } from "@/features/employees/queries/reference-data";
import { RequestsView } from "@/features/time-off/components/requests-view";

interface RequestsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function RequestsPage({
  searchParams,
}: RequestsPageProps) {
  const params = await searchParams;

  const search = parseParam(params.search) || undefined;
  const limit = Number(parseParam(params.limit)) || 25;
  const offset = Number(parseParam(params.offset)) || 0;

  const [requestsResult, policiesResult, referenceData] = await Promise.all([
    listRequests({
      limit,
      offset,
    }),
    listPolicies({
      limit: 100,
      offset: 0,
      sortBy: "name",
      sortOrder: "asc",
    }),
    fetchReferenceData(),
  ]);

  const listData = requestsResult.success
    ? (requestsResult.data?.data ?? [])
    : [];
  const pagination = requestsResult.success
    ? (requestsResult.data?.pagination ?? {
        total: 0,
        limit,
        offset,
        hasMore: false,
      })
    : { total: 0, limit, offset, hasMore: false };

  const policies = policiesResult.success
    ? (policiesResult.data?.data ?? []).map((p) => ({ id: p.id, name: p.name }))
    : [];

  const employees = referenceData.employees;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Time-Off Requests
        </h1>
        <p className="text-muted-foreground">
          Review and manage employee time-off requests
        </p>
      </div>

      {!requestsResult.success && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load requests: {requestsResult.error}
        </div>
      )}

      <RequestsView
        listData={listData}
        pagination={pagination}
        policies={policies}
        employees={employees}
      />
    </div>
  );
}
