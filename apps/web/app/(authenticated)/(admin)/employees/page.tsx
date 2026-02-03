import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { listEmployees } from "@/features/employees/actions/list-employees";
import { listDepartments } from "@/features/departments/actions/list-departments";
import { EmployeeTable } from "@/features/employees/components/employee-table";
import { EmployeeFilters } from "@/features/employees/components/employee-filters";
import type { EmployeeListRow } from "@/features/employees/types";

interface EmployeesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function EmployeesPage({
  searchParams,
}: EmployeesPageProps) {
  const params = await searchParams;

  const search = parseParam(params.search) || undefined;
  const departmentId = parseParam(params.departmentId) || undefined;
  const status = parseParam(params.status) as
    | "active"
    | "inactive"
    | "terminated"
    | "on_leave"
    | "suspended"
    | undefined;
  const type = parseParam(params.type) as
    | "full_time"
    | "part_time"
    | "contract"
    | "temporary"
    | "intern"
    | undefined;
  const limit = Number(parseParam(params.limit)) || 25;
  const offset = Number(parseParam(params.offset)) || 0;

  // Fetch employees and departments in parallel
  const [employeesResult, departmentsResult] = await Promise.all([
    listEmployees({
      limit,
      offset,
      search,
      departmentId,
      employmentStatus: status,
      employmentType: type,
      sortBy: "lastName",
      sortOrder: "asc",
    }),
    listDepartments({
      limit: 100,
      offset: 0,
      sortBy: "name",
      sortOrder: "asc",
    }),
  ]);

  const employees: EmployeeListRow[] = employeesResult.success
    ? (employeesResult.data?.data ?? [])
    : [];
  const pagination = employeesResult.success
    ? (employeesResult.data?.pagination ?? {
        total: 0,
        limit,
        offset,
        hasMore: false,
      })
    : { total: 0, limit, offset, hasMore: false };

  const departments = departmentsResult.success
    ? (departmentsResult.data?.data ?? []).map((d) => ({
        id: d.id,
        name: d.name,
      }))
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Employees</h1>
          <p className="text-muted-foreground">
            Manage your organization&apos;s employees
          </p>
        </div>
        <Button asChild>
          <Link href="/employees/new">
            <Plus className="mr-2 h-4 w-4" />
            Add Employee
          </Link>
        </Button>
      </div>

      <Suspense fallback={<FiltersSkeleton />}>
        <EmployeeFilters departments={departments} />
      </Suspense>

      {!employeesResult.success ? (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load employees: {employeesResult.error}
        </div>
      ) : (
        <EmployeeTable data={employees} pagination={pagination} />
      )}
    </div>
  );
}

function FiltersSkeleton() {
  return (
    <div className="flex gap-3">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-10 w-[180px]" />
      <Skeleton className="h-10 w-[150px]" />
      <Skeleton className="h-10 w-[150px]" />
    </div>
  );
}
