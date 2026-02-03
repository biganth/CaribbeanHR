import { listDivisions } from "@/features/divisions/actions/list-divisions";
import { fetchReferenceData } from "@/features/employees/queries/reference-data";
import { DivisionsView } from "@/features/divisions/components/divisions-view";

interface DivisionsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function DivisionsPage({
  searchParams,
}: DivisionsPageProps) {
  const params = await searchParams;

  const search = parseParam(params.search) || undefined;
  const limit = Number(parseParam(params.limit)) || 25;
  const offset = Number(parseParam(params.offset)) || 0;

  // Fetch list data and reference data in parallel
  const [listResult, referenceData] = await Promise.all([
    listDivisions({
      limit,
      offset,
      search,
      sortBy: "name",
      sortOrder: "asc",
    }),
    fetchReferenceData(),
  ]);

  const listData = listResult.success ? (listResult.data?.data ?? []) : [];
  const pagination = listResult.success
    ? (listResult.data?.pagination ?? {
        total: 0,
        limit,
        offset,
        hasMore: false,
      })
    : { total: 0, limit, offset, hasMore: false };

  const employeeOptions = referenceData.employees;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Divisions</h1>
        <p className="text-muted-foreground">
          Manage your organization&apos;s top-level divisions
        </p>
      </div>

      {!listResult.success && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load divisions: {listResult.error}
        </div>
      )}

      <DivisionsView
        listData={listData}
        pagination={pagination}
        employees={employeeOptions}
      />
    </div>
  );
}
