import { listTemplates } from "@/features/onboarding/actions/list-templates";
import { listDepartments } from "@/features/departments/actions/list-departments";
import { TemplatesView } from "@/features/onboarding/components/templates-view";

function parseParam(
  val: string | string[] | undefined,
  fallback: string,
): string {
  if (Array.isArray(val)) return val[0] ?? fallback;
  return val ?? fallback;
}

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function TemplatesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const search = parseParam(params.search, "");
  const offset = parseInt(parseParam(params.offset, "0"), 10);
  const limit = parseInt(parseParam(params.limit, "25"), 10);

  const [templatesResult, deptResult] = await Promise.all([
    listTemplates({
      search: search || undefined,
      offset,
      limit,
      sortBy: "name",
      sortOrder: "asc",
    }),
    listDepartments({
      limit: 100,
      offset: 0,
      sortBy: "name",
      sortOrder: "asc",
    }),
  ]);

  const listData = templatesResult.success
    ? templatesResult.data!.data
    : [];
  const pagination = templatesResult.success
    ? templatesResult.data!.pagination
    : { total: 0, limit, offset, hasMore: false };

  const departments = deptResult.success
    ? deptResult.data!.data.map((d: { id: string; name: string }) => ({
        id: d.id,
        name: d.name,
      }))
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Onboarding Templates
          </h1>
          <p className="text-muted-foreground">
            Manage reusable onboarding blueprints.
          </p>
        </div>
      </div>

      {!templatesResult.success && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {templatesResult.error || "Failed to load templates."}
        </div>
      )}

      <TemplatesView
        listData={listData}
        pagination={pagination}
        departments={departments}
      />
    </div>
  );
}
