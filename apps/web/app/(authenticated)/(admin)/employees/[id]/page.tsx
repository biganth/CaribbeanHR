import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getEmployee } from "@/features/employees/actions/get-employee";
import { fetchReferenceData } from "@/features/employees/queries/reference-data";
import { EmployeeDetail } from "@/features/employees/components/employee-detail";
import { listTemplates } from "@/features/onboarding/actions/list-templates";
import { listEmployees } from "@/features/employees/actions/list-employees";
import { StartOnboardingButton } from "@/features/onboarding/components/start-onboarding-button";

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

  // Fetch reference data for dropdowns (edit mode) and onboarding data in parallel
  const [referenceData, templatesResult, employeesResult] = await Promise.all([
    fetchReferenceData(),
    listTemplates({ limit: 100, offset: 0, isActive: true }),
    listEmployees({ limit: 200, offset: 0 }),
  ]);

  const onboardingTemplates = templatesResult.success
    ? templatesResult.data!.data.map((t) => ({ id: t.id, name: t.name }))
    : [];

  const employeesList = employeesResult.success
    ? employeesResult.data!.data.map(
        (e: { id: string; firstName: string; lastName: string }) => ({
          id: e.id,
          name: `${e.firstName} ${e.lastName}`,
        }),
      )
    : [];

  const displayName = `${employee.preferredName || employee.firstName} ${employee.lastName}`;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/employees">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">
            {displayName}
          </h1>
          <p className="text-muted-foreground">
            {employee.employeeNumber}
            {employee.jobTitleName ? ` · ${employee.jobTitleName}` : ""}
            {employee.departmentName ? ` · ${employee.departmentName}` : ""}
          </p>
        </div>
        <StartOnboardingButton
          employeeId={employee.id}
          employeeName={displayName}
          templates={onboardingTemplates}
          employees={employeesList}
        />
      </div>

      <EmployeeDetail employee={employee} referenceData={referenceData} />
    </div>
  );
}

