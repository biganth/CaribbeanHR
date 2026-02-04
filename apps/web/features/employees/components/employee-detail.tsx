"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Pencil, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { EmployeeForm } from "./employee-form";
import { EmploymentHistoryTimeline } from "./employment-history-timeline";
import { EmployeeCustomFieldsTab } from "@/features/custom-fields/components/employee-custom-fields-tab";
import { EmployeeDocumentsTab } from "@/features/documents/components/employee-documents-tab";
import type { EmployeeDetailData, ReferenceData } from "../types";

interface EmployeeDetailProps {
  employee: EmployeeDetailData;
  referenceData: ReferenceData;
}

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  active: "default",
  on_leave: "secondary",
  inactive: "outline",
  suspended: "destructive",
  terminated: "destructive",
};

function formatLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  try {
    return format(new Date(value), "MMM d, yyyy");
  } catch {
    return value;
  }
}

function formatCurrency(
  amount: string | null | undefined,
  currency: string | null | undefined,
): string {
  if (!amount) return "—";
  const num = parseFloat(amount);
  if (isNaN(num)) return amount;
  return new Intl.NumberFormat("en-BB", {
    style: "currency",
    currency: currency || "BBD",
  }).format(num);
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div className="grid grid-cols-3 gap-4 py-2">
      <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
      <dd className="col-span-2 text-sm">{value || "—"}</dd>
    </div>
  );
}

export function EmployeeDetail({
  employee,
  referenceData,
}: EmployeeDetailProps) {
  const [isEditing, setIsEditing] = useState(false);

  if (isEditing) {
    return (
      <EmployeeForm
        employee={employee}
        referenceData={referenceData}
        onCancel={() => setIsEditing(false)}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setIsEditing(true)}>
          <Pencil className="mr-2 h-4 w-4" />
          Edit
        </Button>
      </div>

      <Tabs defaultValue="personal">
        <TabsList>
          <TabsTrigger value="personal">Personal</TabsTrigger>
          <TabsTrigger value="employment">Employment</TabsTrigger>
          {employee.canViewSalary && (
            <TabsTrigger value="compensation">Compensation</TabsTrigger>
          )}
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="barbados">Barbados Info</TabsTrigger>
          <TabsTrigger value="emergency">Emergency</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="custom-fields">Custom Fields</TabsTrigger>
        </TabsList>

        <TabsContent value="personal" className="mt-6">
          <div className="rounded-lg border p-6">
            <h3 className="text-lg font-semibold mb-4">Personal Information</h3>
            <dl className="divide-y">
              <DetailRow label="First Name" value={employee.firstName} />
              <DetailRow label="Middle Name" value={employee.middleName} />
              <DetailRow label="Last Name" value={employee.lastName} />
              <DetailRow label="Preferred Name" value={employee.preferredName} />
              <DetailRow
                label="Date of Birth"
                value={formatDate(employee.dateOfBirth)}
              />
              <DetailRow label="Gender" value={formatLabel(employee.gender)} />
              <DetailRow
                label="Marital Status"
                value={formatLabel(employee.maritalStatus)}
              />
              <DetailRow label="Nationality" value={employee.nationality} />
            </dl>

            <Separator className="my-6" />

            <h3 className="text-lg font-semibold mb-4">Contact Information</h3>
            <dl className="divide-y">
              <DetailRow label="Work Email" value={employee.workEmail} />
              <DetailRow label="Personal Email" value={employee.personalEmail} />
              <DetailRow label="Work Phone" value={employee.workPhone} />
              <DetailRow label="Personal Phone" value={employee.personalPhone} />
              <DetailRow label="Mobile Phone" value={employee.mobilePhone} />
            </dl>
          </div>
        </TabsContent>

        <TabsContent value="employment" className="mt-6">
          <div className="rounded-lg border p-6">
            <h3 className="text-lg font-semibold mb-4">Employment Details</h3>
            <dl className="divide-y">
              <DetailRow
                label="Employee Number"
                value={employee.employeeNumber}
              />
              <div className="grid grid-cols-3 gap-4 py-2">
                <dt className="text-sm font-medium text-muted-foreground">
                  Status
                </dt>
                <dd className="col-span-2">
                  <Badge
                    variant={
                      STATUS_VARIANTS[employee.employmentStatus] || "default"
                    }
                  >
                    {formatLabel(employee.employmentStatus)}
                  </Badge>
                </dd>
              </div>
              <DetailRow
                label="Employment Type"
                value={formatLabel(employee.employmentType)}
              />
              <DetailRow
                label="Hire Date"
                value={formatDate(employee.hireDate)}
              />
              <DetailRow
                label="Original Hire Date"
                value={formatDate(employee.originalHireDate)}
              />
              <DetailRow
                label="Termination Date"
                value={formatDate(employee.terminationDate)}
              />
            </dl>

            <Separator className="my-6" />

            <h3 className="text-lg font-semibold mb-4">Job Assignment</h3>
            <dl className="divide-y">
              <DetailRow label="Job Title" value={employee.jobTitleName} />
              <DetailRow label="Department" value={employee.departmentName} />
              <DetailRow label="Division" value={employee.divisionName} />
              <DetailRow label="Location" value={employee.locationName} />
              <DetailRow label="Reports To" value={employee.managerName} />
            </dl>
          </div>
        </TabsContent>

        {employee.canViewSalary && (
          <TabsContent value="compensation" className="mt-6">
            <div className="rounded-lg border p-6">
              <h3 className="text-lg font-semibold mb-4">Compensation</h3>
              <dl className="divide-y">
                <DetailRow
                  label="Salary"
                  value={formatCurrency(
                    employee.salaryAmount,
                    employee.salaryCurrency,
                  )}
                />
                <DetailRow
                  label="Currency"
                  value={employee.salaryCurrency}
                />
                <DetailRow
                  label="Pay Frequency"
                  value={formatLabel(employee.payFrequency)}
                />
                <DetailRow
                  label="Pay Type"
                  value={formatLabel(employee.payType)}
                />
              </dl>
            </div>
          </TabsContent>
        )}

        <TabsContent value="history" className="mt-6">
          <EmploymentHistoryTimeline employeeId={employee.id} />
        </TabsContent>

        <TabsContent value="barbados" className="mt-6">
          <div className="rounded-lg border p-6">
            <h3 className="text-lg font-semibold mb-4">
              Barbados / Identification
            </h3>
            <dl className="divide-y">
              <DetailRow label="National ID" value={employee.nationalId} />
              <DetailRow label="NIS Number" value={employee.nisNumber} />
              <DetailRow label="Tax ID" value={employee.taxId} />
              <DetailRow
                label="Work Permit Number"
                value={employee.workPermitNumber}
              />
              <DetailRow
                label="Work Permit Expiry"
                value={formatDate(employee.workPermitExpiry)}
              />
            </dl>
          </div>
        </TabsContent>

        <TabsContent value="emergency" className="mt-6">
          <div className="rounded-lg border p-6">
            <h3 className="text-lg font-semibold mb-4">Emergency Contact</h3>
            <dl className="divide-y">
              <DetailRow
                label="Contact Name"
                value={employee.emergencyContactName}
              />
              <DetailRow
                label="Relationship"
                value={employee.emergencyContactRelationship}
              />
              <DetailRow
                label="Phone"
                value={employee.emergencyContactPhone}
              />
            </dl>
          </div>
        </TabsContent>

        <TabsContent value="documents" className="mt-6">
          <EmployeeDocumentsTab
            employeeId={employee.id}
            employeeName={`${employee.firstName} ${employee.lastName}`}
          />
        </TabsContent>

        <TabsContent value="custom-fields" className="mt-6">
          <EmployeeCustomFieldsTab employeeId={employee.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
