import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { listSessions } from "@/features/onboarding/actions/list-sessions";
import { SessionsView } from "@/features/onboarding/components/sessions-view";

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

export default async function OnboardingSessionsPage({
  searchParams,
}: PageProps) {
  const params = await searchParams;
  const search = parseParam(params.search, "");
  const status = parseParam(params.status, "");
  const offset = parseInt(parseParam(params.offset, "0"), 10);
  const limit = parseInt(parseParam(params.limit, "25"), 10);

  const result = await listSessions({
    search: search || undefined,
    status: status
      ? (status as
          | "not_started"
          | "in_progress"
          | "completed"
          | "cancelled"
          | "on_hold")
      : undefined,
    offset,
    limit,
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  const listData = result.success ? result.data!.data : [];
  const pagination = result.success
    ? result.data!.pagination
    : { total: 0, limit, offset, hasMore: false };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Onboarding</h1>
          <p className="text-muted-foreground">
            Track and manage employee onboarding sessions.
          </p>
        </div>
      </div>

      {!result.success && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {result.error || "Failed to load sessions."}
        </div>
      )}

      <SessionsView listData={listData} pagination={pagination} />
    </div>
  );
}
