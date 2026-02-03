import { listPolicies } from "@/features/time-off/actions/list-policies";
import { PoliciesView } from "@/features/time-off/components/policies-view";

interface PoliciesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function PoliciesPage({
  searchParams,
}: PoliciesPageProps) {
  const params = await searchParams;

  const search = parseParam(params.search) || undefined;
  const limit = Number(parseParam(params.limit)) || 25;
  const offset = Number(parseParam(params.offset)) || 0;

  const result = await listPolicies({
    limit,
    offset,
    search,
    sortBy: "displayOrder",
    sortOrder: "asc",
  });

  const listData = result.success ? (result.data?.data ?? []) : [];
  const pagination = result.success
    ? (result.data?.pagination ?? {
        total: 0,
        limit,
        offset,
        hasMore: false,
      })
    : { total: 0, limit, offset, hasMore: false };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Time-Off Policies
        </h1>
        <p className="text-muted-foreground">
          Manage leave policies, accrual rules, and Barbados statutory
          requirements
        </p>
      </div>

      {!result.success && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load policies: {result.error}
        </div>
      )}

      <PoliciesView listData={listData} pagination={pagination} />
    </div>
  );
}
