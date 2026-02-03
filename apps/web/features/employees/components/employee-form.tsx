"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { updateEmployee } from "../actions/update-employee";
import { updateEmployeeSchema, type UpdateEmployeeInput } from "../schemas/employee";
import type { EmployeeDetailData, ReferenceData } from "../types";

interface EmployeeFormProps {
  employee: EmployeeDetailData;
  referenceData: ReferenceData;
  onCancel: () => void;
}

const NONE_VALUE = "__none__";

const GENDER_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "non_binary", label: "Non-Binary" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Prefer Not to Say" },
];

const MARITAL_STATUS_OPTIONS = [
  { value: "single", label: "Single" },
  { value: "married", label: "Married" },
  { value: "divorced", label: "Divorced" },
  { value: "widowed", label: "Widowed" },
  { value: "separated", label: "Separated" },
  { value: "domestic_partnership", label: "Domestic Partnership" },
];

const EMPLOYMENT_STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "terminated", label: "Terminated" },
  { value: "on_leave", label: "On Leave" },
  { value: "suspended", label: "Suspended" },
];

const EMPLOYMENT_TYPE_OPTIONS = [
  { value: "full_time", label: "Full Time" },
  { value: "part_time", label: "Part Time" },
  { value: "contract", label: "Contract" },
  { value: "temporary", label: "Temporary" },
  { value: "intern", label: "Intern" },
];

const PAY_FREQUENCY_OPTIONS = [
  { value: "weekly", label: "Weekly" },
  { value: "biweekly", label: "Bi-Weekly" },
  { value: "semi_monthly", label: "Semi-Monthly" },
  { value: "monthly", label: "Monthly" },
  { value: "annually", label: "Annually" },
];

const PAY_TYPE_OPTIONS = [
  { value: "salary", label: "Salary" },
  { value: "hourly", label: "Hourly" },
  { value: "commission", label: "Commission" },
  { value: "piece_rate", label: "Piece Rate" },
];

export function EmployeeForm({
  employee,
  referenceData,
  onCancel,
}: EmployeeFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<UpdateEmployeeInput>({
    resolver: zodResolver(updateEmployeeSchema),
    defaultValues: {
      id: employee.id,
      firstName: employee.firstName,
      middleName: employee.middleName ?? undefined,
      lastName: employee.lastName,
      preferredName: employee.preferredName ?? undefined,
      dateOfBirth: employee.dateOfBirth ?? undefined,
      gender: (employee.gender as UpdateEmployeeInput["gender"]) ?? undefined,
      maritalStatus:
        (employee.maritalStatus as UpdateEmployeeInput["maritalStatus"]) ??
        undefined,
      nationality: employee.nationality ?? undefined,

      personalEmail: employee.personalEmail ?? undefined,
      workEmail: employee.workEmail,
      personalPhone: employee.personalPhone ?? undefined,
      workPhone: employee.workPhone ?? undefined,
      mobilePhone: employee.mobilePhone ?? undefined,

      employeeNumber: employee.employeeNumber,
      hireDate: employee.hireDate,
      originalHireDate: employee.originalHireDate ?? undefined,
      employmentStatus:
        employee.employmentStatus as UpdateEmployeeInput["employmentStatus"],
      employmentType:
        employee.employmentType as UpdateEmployeeInput["employmentType"],

      jobTitleId: employee.jobTitleId ?? undefined,
      departmentId: employee.departmentId ?? undefined,
      divisionId: employee.divisionId ?? undefined,
      locationId: employee.locationId ?? undefined,
      reportsTo: employee.reportsTo ?? undefined,

      salaryAmount: employee.salaryAmount ?? undefined,
      salaryCurrency: employee.salaryCurrency ?? "BBD",
      payFrequency:
        (employee.payFrequency as UpdateEmployeeInput["payFrequency"]) ??
        undefined,
      payType:
        (employee.payType as UpdateEmployeeInput["payType"]) ?? undefined,

      nationalId: employee.nationalId ?? undefined,
      nisNumber: employee.nisNumber ?? undefined,
      taxId: employee.taxId ?? undefined,
      workPermitNumber: employee.workPermitNumber ?? undefined,
      workPermitExpiry: employee.workPermitExpiry ?? undefined,

      emergencyContactName: employee.emergencyContactName ?? undefined,
      emergencyContactRelationship:
        employee.emergencyContactRelationship ?? undefined,
      emergencyContactPhone: employee.emergencyContactPhone ?? undefined,
    },
  });

  function onSubmit(data: UpdateEmployeeInput) {
    setServerError(null);

    startTransition(async () => {
      const result = await updateEmployee(data);

      if (!result.success) {
        setServerError(result.error || "Failed to update employee");

        // Apply field-level errors to the form
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            if (messages?.[0]) {
              form.setError(field as keyof UpdateEmployeeInput, {
                message: messages[0],
              });
            }
          }
        }
        return;
      }

      router.refresh();
      onCancel();
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Edit Employee</h2>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </div>
        </div>

        {serverError && (
          <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
            {serverError}
          </div>
        )}

        <Tabs defaultValue="personal">
          <TabsList>
            <TabsTrigger value="personal">Personal</TabsTrigger>
            <TabsTrigger value="employment">Employment</TabsTrigger>
            {employee.canViewSalary && (
              <TabsTrigger value="compensation">Compensation</TabsTrigger>
            )}
            <TabsTrigger value="barbados">Barbados Info</TabsTrigger>
            <TabsTrigger value="emergency">Emergency</TabsTrigger>
          </TabsList>

          <TabsContent value="personal" className="mt-6 space-y-6">
            <div className="rounded-lg border p-6 space-y-4">
              <h3 className="text-base font-semibold">Personal Information</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name *</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="middleName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Middle Name</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name *</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="preferredName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preferred Name</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dateOfBirth"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date of Birth</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <SelectFormField
                  control={form.control}
                  name="gender"
                  label="Gender"
                  options={GENDER_OPTIONS}
                  nullable
                />
                <SelectFormField
                  control={form.control}
                  name="maritalStatus"
                  label="Marital Status"
                  options={MARITAL_STATUS_OPTIONS}
                  nullable
                />
                <FormField
                  control={form.control}
                  name="nationality"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nationality</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <h3 className="text-base font-semibold pt-4">Contact Information</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="workEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Work Email *</FormLabel>
                      <FormControl>
                        <Input type="email" {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="personalEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Personal Email</FormLabel>
                      <FormControl>
                        <Input type="email" {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="workPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Work Phone</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="personalPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Personal Phone</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="mobilePhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mobile Phone</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="employment" className="mt-6 space-y-6">
            <div className="rounded-lg border p-6 space-y-4">
              <h3 className="text-base font-semibold">Employment Details</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="employeeNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Employee Number *</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <SelectFormField
                  control={form.control}
                  name="employmentStatus"
                  label="Status *"
                  options={EMPLOYMENT_STATUS_OPTIONS}
                />
                <SelectFormField
                  control={form.control}
                  name="employmentType"
                  label="Type *"
                  options={EMPLOYMENT_TYPE_OPTIONS}
                />
                <FormField
                  control={form.control}
                  name="hireDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Hire Date *</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="originalHireDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Original Hire Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <h3 className="text-base font-semibold pt-4">Job Assignment</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <ReferenceSelectField
                  control={form.control}
                  name="jobTitleId"
                  label="Job Title"
                  options={referenceData.jobTitles}
                />
                <ReferenceSelectField
                  control={form.control}
                  name="departmentId"
                  label="Department"
                  options={referenceData.departments}
                />
                <ReferenceSelectField
                  control={form.control}
                  name="divisionId"
                  label="Division"
                  options={referenceData.divisions}
                />
                <ReferenceSelectField
                  control={form.control}
                  name="locationId"
                  label="Location"
                  options={referenceData.locations}
                />
                <ReferenceSelectField
                  control={form.control}
                  name="reportsTo"
                  label="Reports To"
                  options={referenceData.employees.filter(
                    (e) => e.id !== employee.id,
                  )}
                />
              </div>
            </div>
          </TabsContent>

          {employee.canViewSalary && (
            <TabsContent value="compensation" className="mt-6 space-y-6">
              <div className="rounded-lg border p-6 space-y-4">
                <h3 className="text-base font-semibold">Compensation</h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="salaryAmount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Salary Amount</FormLabel>
                        <FormControl>
                          <Input
                            type="text"
                            inputMode="decimal"
                            placeholder="0.00"
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="salaryCurrency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Currency</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            value={field.value ?? "BBD"}
                            maxLength={3}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <SelectFormField
                    control={form.control}
                    name="payFrequency"
                    label="Pay Frequency"
                    options={PAY_FREQUENCY_OPTIONS}
                    nullable
                  />
                  <SelectFormField
                    control={form.control}
                    name="payType"
                    label="Pay Type"
                    options={PAY_TYPE_OPTIONS}
                    nullable
                  />
                </div>
              </div>
            </TabsContent>
          )}

          <TabsContent value="barbados" className="mt-6 space-y-6">
            <div className="rounded-lg border p-6 space-y-4">
              <h3 className="text-base font-semibold">
                Barbados / Identification
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="nationalId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>National ID</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="nisNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>NIS Number</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="taxId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tax ID</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="workPermitNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Work Permit Number</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="workPermitExpiry"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Work Permit Expiry</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="emergency" className="mt-6 space-y-6">
            <div className="rounded-lg border p-6 space-y-4">
              <h3 className="text-base font-semibold">Emergency Contact</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="emergencyContactName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Name</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="emergencyContactRelationship"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Relationship</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="emergencyContactPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </form>
    </Form>
  );
}

// ---------------------------------------------------------------------------
// Reusable select field helpers
// ---------------------------------------------------------------------------

function SelectFormField({
  control,
  name,
  label,
  options,
  nullable,
}: {
  control: ReturnType<typeof useForm<UpdateEmployeeInput>>["control"];
  name: keyof UpdateEmployeeInput;
  label: string;
  options: { value: string; label: string }[];
  nullable?: boolean;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <Select
            value={(field.value as string) || (nullable ? NONE_VALUE : "")}
            onValueChange={(val) =>
              field.onChange(val === NONE_VALUE ? null : val)
            }
          >
            <FormControl>
              <SelectTrigger>
                <SelectValue placeholder="Select..." />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {nullable && (
                <SelectItem value={NONE_VALUE}>None</SelectItem>
              )}
              {options.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function ReferenceSelectField({
  control,
  name,
  label,
  options,
}: {
  control: ReturnType<typeof useForm<UpdateEmployeeInput>>["control"];
  name: keyof UpdateEmployeeInput;
  label: string;
  options: { id: string; name: string }[];
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <Select
            value={(field.value as string) || NONE_VALUE}
            onValueChange={(val) =>
              field.onChange(val === NONE_VALUE ? null : val)
            }
          >
            <FormControl>
              <SelectTrigger>
                <SelectValue placeholder="Select..." />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem value={NONE_VALUE}>None</SelectItem>
              {options.map((opt) => (
                <SelectItem key={opt.id} value={opt.id}>
                  {opt.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
