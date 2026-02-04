import { listDepartments } from "@/features/departments/actions/list-departments";
import { listLocations } from "@/features/locations/actions/list-locations";
import { listEmployees } from "@/features/employees/actions/list-employees";
import { AnnouncementForm } from "@/features/announcements/components/announcement-form";

export default async function NewAnnouncementPage() {
  const [deptResult, locResult, empResult] = await Promise.all([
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
    listEmployees({
      limit: 200,
      offset: 0,
      employmentStatus: "active",
      sortBy: "lastName",
      sortOrder: "asc",
    }),
  ]);

  const departments =
    deptResult.success && deptResult.data
      ? deptResult.data.data.map((d) => ({ id: d.id, name: d.name }))
      : [];

  const locations =
    locResult.success && locResult.data
      ? locResult.data.data.map((l) => ({ id: l.id, name: l.name }))
      : [];

  const employees =
    empResult.success && empResult.data
      ? empResult.data.data.map((e) => ({
          id: e.id,
          firstName: e.firstName,
          lastName: e.lastName,
          employeeNumber: e.employeeNumber,
        }))
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          New Announcement
        </h1>
        <p className="text-muted-foreground">
          Create a new company announcement
        </p>
      </div>
      <AnnouncementForm
        mode="create"
        departments={departments}
        locations={locations}
        employees={employees}
      />
    </div>
  );
}
