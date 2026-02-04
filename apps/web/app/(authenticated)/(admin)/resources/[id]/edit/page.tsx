import { notFound } from "next/navigation";
import { getResource } from "@/features/company-resources/actions/resources";
import { listDepartments } from "@/features/departments/actions/list-departments";
import { ResourceForm } from "@/features/company-resources/components/resource-form";

const ROLES = [
  { value: "admin", label: "Admin" },
  { value: "hr_manager", label: "HR Manager" },
  { value: "manager", label: "Manager" },
  { value: "employee", label: "Employee" },
];

export default async function EditResourcePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [resourceResult, deptResult] = await Promise.all([
    getResource({ id }),
    listDepartments({
      limit: 100,
      offset: 0,
      isActive: true,
      sortBy: "name",
      sortOrder: "asc",
    }),
  ]);

  if (!resourceResult.success || !resourceResult.data) {
    notFound();
  }

  const resource = resourceResult.data;

  const departments =
    deptResult.success && deptResult.data
      ? deptResult.data.data.map((d) => ({ id: d.id, name: d.name }))
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Edit Resource</h1>
        <p className="text-muted-foreground">
          Update resource details and visibility
        </p>
      </div>
      <ResourceForm
        mode="edit"
        departments={departments}
        roles={ROLES}
        initialData={resource}
      />
    </div>
  );
}
