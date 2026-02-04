import { Shield } from "lucide-react";
import { listAuditLogs } from "@/features/audit/actions/list-audit-logs";
import { AuditLogTable } from "@/features/audit/components/audit-log-table";
import { AuditLogFilters } from "@/features/audit/components/audit-log-filters";

interface AuditLogPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function AuditLogPage({ searchParams }: AuditLogPageProps) {
  const params = await searchParams;

  const tableName = parseParam(params.tableName);
  const action = parseParam(params.action) as "INSERT" | "UPDATE" | "DELETE" | undefined;
  const offset = Number(parseParam(params.offset)) || 0;

  const result = await listAuditLogs({
    limit: 50,
    offset,
    tableName,
    action,
  });

  const data = result.success ? result.data?.data ?? [] : [];
  const pagination = result.success
    ? result.data?.pagination ?? { total: 0, limit: 50, offset: 0, hasMore: false }
    : { total: 0, limit: 50, offset: 0, hasMore: false };
  const tableNames = result.success ? result.data?.tableNames ?? [] : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
          <Shield className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Audit Log</h2>
          <p className="text-muted-foreground">
            System-wide audit trail of data changes
          </p>
        </div>
      </div>

      {!result.success ? (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          {result.error === "Forbidden"
            ? "Access denied. The audit log is restricted to super administrators."
            : `Failed to load audit logs: ${result.error}`}
        </div>
      ) : (
        <>
          <AuditLogFilters tableNames={tableNames} />
          <AuditLogTable data={data} pagination={pagination} />
        </>
      )}
    </div>
  );
}
