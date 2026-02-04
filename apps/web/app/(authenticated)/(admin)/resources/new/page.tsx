import { listDepartments } from "@/features/departments/actions/list-departments";
import { ResourceForm } from "@/features/company-resources/components/resource-form";

const ROLES = [
  { value: "admin", label: "Admin" },
  { value: "hr_manager", label: "HR Manager" },
  { value: "manager", label: "Manager" },
  { value: "employee", label: "Employee" },
];

export default async function NewResourcePage() {
  const deptResult = await listDepartments({
    limit: 100,
    offset: 0,
    isActive: true,
    sortBy: "name",
    sortOrder: "asc",
  });

  const departments =
    deptResult.success && deptResult.data
      ? deptResult.data.data.map((d) => ({ id: d.id, name: d.name }))
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Resource</h1>
        <p className="text-muted-foreground">
          Add a new company resource for employees
        </p>
      </div>
      <ResourceForm
        mode="create"
        departments={departments}
        roles={ROLES}
      />
    </div>
  );
}
