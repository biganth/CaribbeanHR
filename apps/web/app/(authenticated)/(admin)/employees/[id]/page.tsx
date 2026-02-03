import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getEmployee } from "@/features/employees/actions/get-employee";
import {
  db,
  departments,
  divisions,
  locations,
  jobTitles,
  employees,
} from "@poultry-pro/db";
import { eq, and, isNull, asc } from "drizzle-orm";
import { withAuth } from "@poultry-pro/auth";
import { EmployeeDetail } from "@/features/employees/components/employee-detail";

interface EmployeeDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function EmployeeDetailPage({
  params,
}: EmployeeDetailPageProps) {
  const { id } = await params;

  // Fetch employee data
  const result = await getEmployee({ id });

  if (!result.success || !result.data) {
    notFound();
  }

  const employee = result.data;

  // Fetch reference data for dropdowns (edit mode) in parallel
  const referenceData = await fetchReferenceData();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/employees">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {employee.preferredName || employee.firstName} {employee.lastName}
          </h1>
          <p className="text-muted-foreground">
            {employee.employeeNumber}
            {employee.jobTitleName ? ` · ${employee.jobTitleName}` : ""}
            {employee.departmentName ? ` · ${employee.departmentName}` : ""}
          </p>
        </div>
      </div>

      <EmployeeDetail employee={employee} referenceData={referenceData} />
    </div>
  );
}

async function fetchReferenceData() {
  // Use withAuth to get orgId, then query reference tables directly
  const fetcher = withAuth(async (_input: void, ctx) => {
    const [deptResult, divResult, locResult, jtResult, empResult] =
      await Promise.all([
        db
          .select({ id: departments.id, name: departments.name })
          .from(departments)
          .where(
            and(
              eq(departments.orgId, ctx.orgId),
              isNull(departments.deletedAt),
            ),
          )
          .orderBy(asc(departments.name)),
        db
          .select({ id: divisions.id, name: divisions.name })
          .from(divisions)
          .where(
            and(eq(divisions.orgId, ctx.orgId), isNull(divisions.deletedAt)),
          )
          .orderBy(asc(divisions.name)),
        db
          .select({ id: locations.id, name: locations.name })
          .from(locations)
          .where(
            and(eq(locations.orgId, ctx.orgId), isNull(locations.deletedAt)),
          )
          .orderBy(asc(locations.name)),
        db
          .select({ id: jobTitles.id, title: jobTitles.title })
          .from(jobTitles)
          .where(
            and(
              eq(jobTitles.orgId, ctx.orgId),
              isNull(jobTitles.deletedAt),
            ),
          )
          .orderBy(asc(jobTitles.title)),
        db
          .select({
            id: employees.id,
            firstName: employees.firstName,
            lastName: employees.lastName,
          })
          .from(employees)
          .where(
            and(
              eq(employees.orgId, ctx.orgId),
              isNull(employees.deletedAt),
              eq(employees.employmentStatus, "active"),
            ),
          )
          .orderBy(asc(employees.lastName), asc(employees.firstName)),
      ]);

    return {
      departments: deptResult,
      divisions: divResult,
      locations: locResult,
      jobTitles: jtResult.map((jt) => ({ id: jt.id, name: jt.title })),
      employees: empResult.map((e) => ({
        id: e.id,
        name: `${e.firstName} ${e.lastName}`,
      })),
    };
  });

  const result = await fetcher(undefined as void);
  if (!result.success || !result.data) {
    return {
      departments: [],
      divisions: [],
      locations: [],
      jobTitles: [],
      employees: [],
    };
  }
  return result.data;
}
