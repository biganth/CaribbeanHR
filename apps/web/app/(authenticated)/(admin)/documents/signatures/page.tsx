import Link from "next/link";
import { Plus, PenTool } from "lucide-react";
import { Button } from "@/components/ui/button";
import { listSignatureRequests } from "@/features/documents/actions/signatures";
import { SignatureTable } from "@/features/documents/components/signature-table";

interface SignaturesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function SignaturesPage({
  searchParams,
}: SignaturesPageProps) {
  const params = await searchParams;

  const search = parseParam(params.search) || undefined;
  const status = parseParam(params.status) as
    | "draft"
    | "pending"
    | "completed"
    | "cancelled"
    | "expired"
    | undefined;
  const limit = Number(parseParam(params.limit)) || 25;
  const offset = Number(parseParam(params.offset)) || 0;

  const result = await listSignatureRequests({
    limit,
    offset,
    search,
    status,
  });

  const data = result.success ? (result.data?.data ?? []) : [];
  const total = result.success ? (result.data?.total ?? 0) : 0;
  const pagination = {
    total,
    limit,
    offset,
    hasMore: offset + limit < total,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            E-Signatures
          </h1>
          <p className="text-muted-foreground">
            Request and track document signatures
          </p>
        </div>
        <Button asChild>
          <Link href="/documents/signatures/new">
            <Plus className="mr-2 h-4 w-4" />
            New Request
          </Link>
        </Button>
      </div>

      {/* Status filter tabs */}
      <div className="flex gap-2">
        {[
          { label: "All", value: undefined },
          { label: "Draft", value: "draft" },
          { label: "Pending", value: "pending" },
          { label: "Completed", value: "completed" },
          { label: "Cancelled", value: "cancelled" },
        ].map((tab) => {
          const isActive = status === tab.value;
          const href = tab.value
            ? `?status=${tab.value}`
            : "/documents/signatures";
          return (
            <Button
              key={tab.label}
              variant={isActive ? "default" : "outline"}
              size="sm"
              asChild
            >
              <Link href={href}>{tab.label}</Link>
            </Button>
          );
        })}
      </div>

      {!result.success ? (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load signature requests: {result.error}
        </div>
      ) : (
        <SignatureTable data={data} pagination={pagination} />
      )}
    </div>
  );
}
