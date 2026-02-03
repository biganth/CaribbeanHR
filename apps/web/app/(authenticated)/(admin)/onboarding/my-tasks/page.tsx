import { listMyTasks } from "@/features/onboarding/actions/my-tasks";
import { MyTasksView } from "@/features/onboarding/components/my-tasks-view";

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

export default async function MyTasksPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const status = parseParam(params.status, "");
  const offset = parseInt(parseParam(params.offset, "0"), 10);
  const limit = parseInt(parseParam(params.limit, "50"), 10);

  const result = await listMyTasks({
    status: status
      ? (status as "pending" | "in_progress" | "completed" | "skipped" | "blocked")
      : undefined,
    offset,
    limit,
  });

  const listData = result.success ? result.data!.data : [];
  const pagination = result.success
    ? result.data!.pagination
    : { total: 0, limit, offset, hasMore: false };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Onboarding Tasks</h1>
        <p className="text-muted-foreground">
          Tasks assigned to you for onboarding new employees.
        </p>
      </div>

      {!result.success && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {result.error || "Failed to load tasks."}
        </div>
      )}

      <MyTasksView listData={listData} pagination={pagination} />
    </div>
  );
}
