"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Pencil, X, Clock, CheckCircle2, XCircle, Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import type { EmployeeDetailData } from "@/features/employees/types";
import { ProfileEditForm } from "./profile-edit-form";
import { ChangeRequestList } from "./change-request-list";

interface MyProfileProps {
  employee: EmployeeDetailData;
  pendingRequests: ChangeRequestItem[];
}

export interface ChangeRequestItem {
  id: string;
  fieldName: string;
  currentValue: string | null;
  requestedValue: string | null;
  status: "pending" | "approved" | "denied" | "cancelled";
  reason: string | null;
  reviewerNotes: string | null;
  createdAt: string | Date;
  reviewedAt: string | Date | null;
}

const STATUS_VARIANTS: Record<
  string,
  "default" | "secondary" | "outline" | "destructive"
> = {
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
  pendingChange,
}: {
  label: string;
  value: string | null | undefined;
  pendingChange?: string | null;
}) {
  return (
    <div className="grid grid-cols-3 gap-4 py-2">
      <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
      <dd className="col-span-2 text-sm">
        {value || "—"}
        {pendingChange && (
          <span className="ml-2 text-xs text-amber-600">
            <Clock className="inline h-3 w-3 mr-1" />
            Pending: {pendingChange}
          </span>
        )}
      </dd>
    </div>
  );
}

export function MyProfile({ employee, pendingRequests }: MyProfileProps) {
  const [isEditing, setIsEditing] = useState(false);

  // Map pending requests by field name for inline indicators
  const pendingByField = new Map(
    pendingRequests
      .filter((r) => r.status === "pending")
      .map((r) => [r.fieldName, r.requestedValue]),
  );

  if (isEditing) {
    return (
      <ProfileEditForm
        employee={employee}
        pendingRequests={pendingRequests}
        onCancel={() => setIsEditing(false)}
        onSaved={() => setIsEditing(false)}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            {employee.preferredName || employee.firstName} {employee.lastName}
          </h1>
          <p className="text-muted-foreground">
            {employee.jobTitleName}
            {employee.departmentName && ` · ${employee.departmentName}`}
          </p>
        </div>
        <Button onClick={() => setIsEditing(true)}>
          <Pencil className="mr-2 h-4 w-4" />
          Edit Profile
        </Button>
      </div>

      <Tabs defaultValue="personal">
        <TabsList>
          <TabsTrigger value="personal">Personal</TabsTrigger>
          <TabsTrigger value="employment">Employment</TabsTrigger>
          <TabsTrigger value="compensation">Compensation</TabsTrigger>
          <TabsTrigger value="emergency">Emergency Contact</TabsTrigger>
          <TabsTrigger value="requests">
            Change Requests
            {pendingRequests.filter((r) => r.status === "pending").length >
              0 && (
              <Badge variant="secondary" className="ml-2">
                {pendingRequests.filter((r) => r.status === "pending").length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="personal" className="mt-6">
          <div className="rounded-lg border p-6">
            <h3 className="text-lg font-semibold mb-4">
              Personal Information
            </h3>
            <dl className="divide-y">
              <DetailRow
                label="First Name"
                value={employee.firstName}
                pendingChange={pendingByField.get("firstName")}
              />
              <DetailRow
                label="Middle Name"
                value={employee.middleName}
                pendingChange={pendingByField.get("middleName")}
              />
              <DetailRow
                label="Last Name"
                value={employee.lastName}
                pendingChange={pendingByField.get("lastName")}
              />
              <DetailRow
                label="Preferred Name"
                value={employee.preferredName}
                pendingChange={pendingByField.get("preferredName")}
              />
              <DetailRow
                label="Date of Birth"
                value={formatDate(employee.dateOfBirth)}
              />
              <DetailRow
                label="Gender"
                value={formatLabel(employee.gender)}
              />
              <DetailRow
                label="Marital Status"
                value={formatLabel(employee.maritalStatus)}
                pendingChange={pendingByField.get("maritalStatus")}
              />
              <DetailRow label="Nationality" value={employee.nationality} />
            </dl>

            <Separator className="my-6" />

            <h3 className="text-lg font-semibold mb-4">
              Contact Information
            </h3>
            <dl className="divide-y">
              <DetailRow label="Work Email" value={employee.workEmail} />
              <DetailRow
                label="Personal Email"
                value={employee.personalEmail}
              />
              <DetailRow label="Work Phone" value={employee.workPhone} />
              <DetailRow
                label="Personal Phone"
                value={employee.personalPhone}
              />
              <DetailRow label="Mobile Phone" value={employee.mobilePhone} />
            </dl>
          </div>
        </TabsContent>

        <TabsContent value="employment" className="mt-6">
          <div className="rounded-lg border p-6">
            <h3 className="text-lg font-semibold mb-4">
              Employment Details
            </h3>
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
            </dl>

            <Separator className="my-6" />

            <h3 className="text-lg font-semibold mb-4">Job Assignment</h3>
            <dl className="divide-y">
              <DetailRow label="Job Title" value={employee.jobTitleName} />
              <DetailRow
                label="Department"
                value={employee.departmentName}
              />
              <DetailRow label="Division" value={employee.divisionName} />
              <DetailRow label="Location" value={employee.locationName} />
              <DetailRow label="Reports To" value={employee.managerName} />
            </dl>
          </div>
        </TabsContent>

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
              <DetailRow label="Currency" value={employee.salaryCurrency} />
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

        <TabsContent value="emergency" className="mt-6">
          <div className="rounded-lg border p-6">
            <h3 className="text-lg font-semibold mb-4">
              Emergency Contact
            </h3>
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

        <TabsContent value="requests" className="mt-6">
          <ChangeRequestList requests={pendingRequests} showCancel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
