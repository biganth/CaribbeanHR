import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { fetchReferenceData } from "@/features/employees/queries/reference-data";
import { EmployeeCreateWizard } from "@/features/employees/components/employee-create-wizard";

export default async function NewEmployeePage() {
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
          <h1 className="text-2xl font-bold tracking-tight">New Employee</h1>
          <p className="text-muted-foreground">
            Add a new employee to your organization
          </p>
        </div>
      </div>

      <EmployeeCreateWizard referenceData={referenceData} />
    </div>
  );
}
