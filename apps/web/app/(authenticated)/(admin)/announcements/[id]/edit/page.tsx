import { notFound } from "next/navigation";
import { listDepartments } from "@/features/departments/actions/list-departments";
import { listLocations } from "@/features/locations/actions/list-locations";
import { listEmployees } from "@/features/employees/actions/list-employees";
import { getAnnouncement } from "@/features/announcements/actions/announcements";
import { AnnouncementForm } from "@/features/announcements/components/announcement-form";

export default async function EditAnnouncementPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [announcementResult, deptResult, locResult, empResult] =
    await Promise.all([
      getAnnouncement({ id }),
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

  if (!announcementResult.success || !announcementResult.data) {
    notFound();
  }

  const announcement = announcementResult.data;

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
          Edit Announcement
        </h1>
        <p className="text-muted-foreground">
          Modify announcement details and settings
        </p>
      </div>
      <AnnouncementForm
        mode="edit"
        departments={departments}
        locations={locations}
        employees={employees}
        initialData={{
          id: announcement.id,
          title: announcement.title,
          content: announcement.content,
          targetAudience: announcement.targetAudience,
          targetDepartmentIds: announcement.targetDepartmentIds,
          targetLocationIds: announcement.targetLocationIds,
          targetEmployeeIds: announcement.targetEmployeeIds,
          priority: announcement.priority,
          isPinned: announcement.isPinned,
          showOnDashboard: announcement.showOnDashboard,
          publishAt: announcement.publishAt,
          expiresAt: announcement.expiresAt,
          requiresAcknowledgment: announcement.requiresAcknowledgment,
          status: announcement.status,
        }}
      />
    </div>
  );
}
