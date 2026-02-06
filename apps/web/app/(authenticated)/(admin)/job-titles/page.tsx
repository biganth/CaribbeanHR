import { listJobTitles } from "@/features/job-titles/actions/list-job-titles";
import { fetchReferenceData } from "@/features/employees/queries/reference-data";
import { JobTitlesView } from "@/features/job-titles/components/job-titles-view";

interface JobTitlesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function JobTitlesPage({
  searchParams,
}: JobTitlesPageProps) {
  const params = await searchParams;

  const search = parseParam(params.search) || undefined;
  const limit = Number(parseParam(params.limit)) || 25;
  const offset = Number(parseParam(params.offset)) || 0;

  // Fetch list data and reference data in parallel
  const [listResult, referenceData] = await Promise.all([
    listJobTitles({
      limit,
      offset,
      search,
      sortBy: "title",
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

  const deptOptions = referenceData.departments;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Job Titles</h1>
        <p className="text-muted-foreground">
          Manage job titles, pay grades, and salary ranges
        </p>
      </div>

      {!listResult.success && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load job titles: {listResult.error}
        </div>
      )}

      <JobTitlesView
        listData={listData}
        pagination={pagination}
        departments={deptOptions}
      />
    </div>
  );
}
