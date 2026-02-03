import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getEmployee } from "@/features/employees/actions/get-employee";
import { fetchReferenceData } from "@/features/employees/queries/reference-data";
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

