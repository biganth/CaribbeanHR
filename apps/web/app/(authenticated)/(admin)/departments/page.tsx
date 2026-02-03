import { listDepartments } from "@/features/departments/actions/list-departments";
import { getDepartmentTree } from "@/features/departments/actions/get-department-tree";
import { fetchReferenceData } from "@/features/employees/queries/reference-data";
import { DepartmentsView } from "@/features/departments/components/departments-view";

interface DepartmentsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function DepartmentsPage({
  searchParams,
}: DepartmentsPageProps) {
  const params = await searchParams;

  const search = parseParam(params.search) || undefined;
  const view = (parseParam(params.view) as "list" | "tree") || "list";
  const limit = Number(parseParam(params.limit)) || 25;
  const offset = Number(parseParam(params.offset)) || 0;

  // Fetch list data, tree data, and reference data in parallel
  const [listResult, treeResult, referenceData] = await Promise.all([
    listDepartments({
      limit,
      offset,
      search,
      sortBy: "name",
      sortOrder: "asc",
    }),
    getDepartmentTree({}),
    fetchReferenceData(),
  ]);

  const listData = listResult.success ? (listResult.data?.data ?? []) : [];
  const pagination = listResult.success
    ? (listResult.data?.pagination ?? {
        total: 0,
        limit,
        offset,
        hasMore: false,
      })
    : { total: 0, limit, offset, hasMore: false };

  const treeData = treeResult.success ? (treeResult.data ?? []) : [];

  // Reference data for the form
  const deptOptions = referenceData.departments;
  const employeeOptions = referenceData.employees;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Departments</h1>
        <p className="text-muted-foreground">
          Manage your organization&apos;s department structure
        </p>
      </div>

      {!listResult.success && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load departments: {listResult.error}
        </div>
      )}

      <DepartmentsView
        listData={listData}
        pagination={pagination}
        treeData={treeData}
        departments={deptOptions}
        employees={employeeOptions}
        initialView={view}
      />
    </div>
  );
}
