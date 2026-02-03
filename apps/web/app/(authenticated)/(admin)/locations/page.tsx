import { listLocations } from "@/features/locations/actions/list-locations";
import { LocationsView } from "@/features/locations/components/locations-view";

interface LocationsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function LocationsPage({
  searchParams,
}: LocationsPageProps) {
  const params = await searchParams;

  const search = parseParam(params.search) || undefined;
  const limit = Number(parseParam(params.limit)) || 25;
  const offset = Number(parseParam(params.offset)) || 0;

  const listResult = await listLocations({
    limit,
    offset,
    search,
    sortBy: "name",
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
        <h1 className="text-2xl font-bold tracking-tight">Locations</h1>
        <p className="text-muted-foreground">
          Manage your organization&apos;s physical locations
        </p>
      </div>

      {!listResult.success && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load locations: {listResult.error}
        </div>
      )}

      <LocationsView listData={listData} pagination={pagination} />
    </div>
  );
}
