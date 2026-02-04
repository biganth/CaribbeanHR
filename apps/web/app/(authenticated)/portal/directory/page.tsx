import { searchDirectory } from "@/features/self-service/actions/directory";
import { listDepartments } from "@/features/departments/actions/list-departments";
import { listLocations } from "@/features/locations/actions/list-locations";
import { EmployeeDirectory } from "@/features/self-service/components/employee-directory";

export default async function PortalDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const search =
    typeof params.search === "string" ? params.search : undefined;
  const departmentId =
    typeof params.departmentId === "string" ? params.departmentId : undefined;
  const locationId =
    typeof params.locationId === "string" ? params.locationId : undefined;
  const page = typeof params.page === "string" ? parseInt(params.page, 10) : 1;
  const limit = 24;
  const offset = (page - 1) * limit;

  const [directoryResult, departmentsResult, locationsResult] =
    await Promise.all([
      searchDirectory({
        limit,
        offset,
        search: search || null,
        departmentId: departmentId || null,
        locationId: locationId || null,
      }),
      listDepartments({
        limit: 100,
        offset: 0,
        isActive: true,
        sortBy: "name",
        sortOrder: "asc",
      }),
      listLocations({
        limit: 100,
        offset: 0,
        isActive: true,
        sortBy: "name",
        sortOrder: "asc",
      }),
    ]);

  const entries =
    directoryResult.success && directoryResult.data
      ? directoryResult.data.data
      : [];
  const pagination =
    directoryResult.success && directoryResult.data
      ? directoryResult.data.pagination
      : { total: 0, limit, offset, hasMore: false };

  const departmentOptions =
    departmentsResult.success && departmentsResult.data
      ? departmentsResult.data.data.map((d) => ({ id: d.id, name: d.name }))
      : [];

  const locationOptions =
    locationsResult.success && locationsResult.data
      ? locationsResult.data.data.map((l) => ({ id: l.id, name: l.name }))
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Employee Directory
        </h1>
        <p className="text-muted-foreground">
          Find and connect with your colleagues
        </p>
      </div>
      <EmployeeDirectory
        entries={entries}
        pagination={pagination}
        departments={departmentOptions}
        locations={locationOptions}
        currentSearch={search}
        currentDepartmentId={departmentId}
        currentLocationId={locationId}
        currentPage={page}
      />
    </div>
  );
}
