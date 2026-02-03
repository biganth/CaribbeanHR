import { listCustomFields } from "@/features/custom-fields/actions/list-custom-fields";
import { CustomFieldsView } from "@/features/custom-fields/components/custom-fields-view";

interface CustomFieldsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function CustomFieldsPage({
  searchParams,
}: CustomFieldsPageProps) {
  const params = await searchParams;

  const search = parseParam(params.search) || undefined;
  const limit = Number(parseParam(params.limit)) || 25;
  const offset = Number(parseParam(params.offset)) || 0;

  const listResult = await listCustomFields({
    limit,
    offset,
    search,
    sortBy: "displayOrder",
    sortOrder: "asc",
  });

  const listData = listResult.success ? (listResult.data?.data ?? []) : [];
  const pagination = listResult.success
    ? (listResult.data?.pagination ?? {
        total: 0,
        limit,
        offset,
        hasMore: false,
      })
    : { total: 0, limit, offset, hasMore: false };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Custom Fields</h1>
        <p className="text-muted-foreground">
          Define custom fields to capture additional data on employee records
        </p>
      </div>

      {!listResult.success && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load custom fields: {listResult.error}
        </div>
      )}

      <CustomFieldsView listData={listData} pagination={pagination} />
    </div>
  );
}
