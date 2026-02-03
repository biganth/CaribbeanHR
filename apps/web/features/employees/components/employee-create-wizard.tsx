"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  User,
  Briefcase,
  DollarSign,
  Phone,
  ClipboardCheck,
  SlidersHorizontal,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { createEmployee } from "../actions/create-employee";
import {
  createEmployeeSchema,
  type CreateEmployeeInput,
} from "../schemas/employee";
import { getCustomFieldValues } from "@/features/custom-fields/actions/get-custom-field-values";
import { saveCustomFieldValues } from "@/features/custom-fields/actions/save-custom-field-values";
import { CustomFieldRenderer } from "@/features/custom-fields/components/custom-field-renderer";
import type { CustomFieldWithValue } from "@/features/custom-fields/actions/get-custom-field-values";
import type { ReferenceData } from "../types";
import {
  TextFormField,
  SelectFormField,
  ReferenceSelectField,
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  EMPLOYMENT_STATUS_OPTIONS,
  EMPLOYMENT_TYPE_OPTIONS,
  PAY_FREQUENCY_OPTIONS,
  PAY_TYPE_OPTIONS,
} from "./form-fields";

// ---------------------------------------------------------------------------
// Step definitions
// ---------------------------------------------------------------------------

const STEPS = [
  { id: "personal", label: "Personal Info", icon: User },
  { id: "job", label: "Job Info", icon: Briefcase },
  { id: "compensation", label: "Compensation", icon: DollarSign },
  { id: "emergency", label: "Emergency Contact", icon: Phone },
  { id: "custom-fields", label: "Custom Fields", icon: SlidersHorizontal },
  { id: "review", label: "Review & Submit", icon: ClipboardCheck },
] as const;

type StepId = (typeof STEPS)[number]["id"];

/** Fields validated per step (for partial validation before advancing) */
const STEP_FIELDS: Record<StepId, (keyof CreateEmployeeInput)[]> = {
  personal: [
    "firstName",
    "middleName",
    "lastName",
    "preferredName",
    "dateOfBirth",
    "gender",
    "maritalStatus",
    "nationality",
    "workEmail",
    "personalEmail",
    "workPhone",
    "personalPhone",
    "mobilePhone",
  ],
  job: [
    "employeeNumber",
    "hireDate",
    "originalHireDate",
    "employmentStatus",
    "employmentType",
    "jobTitleId",
    "departmentId",
    "divisionId",
    "locationId",
    "reportsTo",
  ],
  compensation: [
    "salaryAmount",
    "salaryCurrency",
    "payFrequency",
    "payType",
  ],
  emergency: [
    "emergencyContactName",
    "emergencyContactRelationship",
    "emergencyContactPhone",
  ],
  "custom-fields": [],
  review: [],
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface EmployeeCreateWizardProps {
  referenceData: ReferenceData;
  suggestedEmployeeNumber?: string;
}

export function EmployeeCreateWizard({
  referenceData,
  suggestedEmployeeNumber = "",
}: EmployeeCreateWizardProps) {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);

  // Custom fields state
  const [customFieldDefs, setCustomFieldDefs] = useState<CustomFieldWithValue[]>([]);
  const [customFieldValues, setCustomFieldValues] = useState<
    Record<string, string | number | boolean | null>
  >({});
  const [customFieldsLoaded, setCustomFieldsLoaded] = useState(false);

  const form = useForm<CreateEmployeeInput>({
    resolver: zodResolver(createEmployeeSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      workEmail: "",
      employeeNumber: suggestedEmployeeNumber,
      hireDate: "",
      employmentStatus: "active",
      employmentType: "full_time",
      salaryCurrency: "BBD",
    },
  });

  const stepId = STEPS[currentStep].id;

  // Load custom field definitions when reaching the custom fields step
  useEffect(() => {
    if (stepId === "custom-fields" && !customFieldsLoaded) {
      // Use a dummy entity ID — we just need the definitions, not values
      const dummyId = "00000000-0000-0000-0000-000000000000";
      getCustomFieldValues({
        entityType: "employees",
        entityId: dummyId,
      }).then((result) => {
        if (result.success && result.data) {
          setCustomFieldDefs(result.data);
        }
        setCustomFieldsLoaded(true);
      });
    }
  }, [stepId, customFieldsLoaded]);

  async function goNext() {
    // Validate only the current step's fields
    const fields = STEP_FIELDS[stepId];
    if (fields.length > 0) {
      const valid = await form.trigger(fields);
      if (!valid) return;
    }
    setCurrentStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function goBack() {
    setCurrentStep((s) => Math.max(s - 1, 0));
  }

  function onSubmit(data: CreateEmployeeInput) {
    setServerError(null);

    startTransition(async () => {
      const result = await createEmployee(data);

      if (!result.success) {
        setServerError(result.error || "Failed to create employee");

        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            if (messages?.[0]) {
              form.setError(field as keyof CreateEmployeeInput, {
                message: messages[0],
              });
            }
          }
          // Navigate to the step containing the first error field
          const errorField = Object.keys(
            result.fieldErrors,
          )[0] as keyof CreateEmployeeInput;
          if (errorField) {
            const errorStepIndex = STEPS.findIndex((step) =>
              STEP_FIELDS[step.id].includes(errorField),
            );
            if (errorStepIndex >= 0) {
              setCurrentStep(errorStepIndex);
            }
          }
        }
        return;
      }

      // Save custom field values if the employee was created and there are values
      const hasCustomValues = Object.values(customFieldValues).some(
        (v) => v !== null && v !== undefined && v !== "",
      );
      if (result.data?.id && hasCustomValues) {
        await saveCustomFieldValues({
          entityType: "employees",
          entityId: result.data.id,
          values: customFieldValues,
        });
      }

      router.push("/employees");
      router.refresh();
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Step indicator */}
        <nav aria-label="Progress">
          <ol className="flex items-center gap-2">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              const isCompleted = index < currentStep;
              const isCurrent = index === currentStep;
              return (
                <li key={step.id} className="flex items-center gap-2">
                  {index > 0 && (
                    <Separator
                      className={`w-8 ${isCompleted ? "bg-primary" : "bg-muted"}`}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (index < currentStep) setCurrentStep(index);
                    }}
                    disabled={index > currentStep}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                      isCurrent
                        ? "bg-primary text-primary-foreground"
                        : isCompleted
                          ? "bg-primary/20 text-primary cursor-pointer hover:bg-primary/30"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Icon className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden sm:inline">{step.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {serverError && (
          <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
            {serverError}
          </div>
        )}

        {/* Step content */}
        <div className="rounded-lg border p-6">
          {stepId === "personal" && (
            <PersonalStep control={form.control} />
          )}
          {stepId === "job" && (
            <JobStep control={form.control} referenceData={referenceData} />
          )}
          {stepId === "compensation" && (
            <CompensationStep control={form.control} />
          )}
          {stepId === "emergency" && (
            <EmergencyStep control={form.control} />
          )}
          {stepId === "custom-fields" && (
            <CustomFieldsStep
              fields={customFieldDefs}
              values={customFieldValues}
              onChange={(defId, val) =>
                setCustomFieldValues((prev) => ({ ...prev, [defId]: val }))
              }
              loaded={customFieldsLoaded}
            />
          )}
          {stepId === "review" && (
            <ReviewStep values={form.getValues()} referenceData={referenceData} />
          )}
        </div>

        {/* Navigation buttons */}
        <div className="flex justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={currentStep === 0 ? () => router.push("/employees") : goBack}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            {currentStep === 0 ? "Cancel" : "Back"}
          </Button>

          {currentStep < STEPS.length - 1 ? (
            <Button type="button" onClick={goNext}>
              Next
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Employee
            </Button>
          )}
        </div>
      </form>
    </Form>
  );
}

// ---------------------------------------------------------------------------
// Step 1: Personal Info
// ---------------------------------------------------------------------------

import type { Control } from "react-hook-form";

function PersonalStep({
  control,
}: {
  control: Control<CreateEmployeeInput>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Personal Information</h3>
        <p className="text-sm text-muted-foreground">
          Basic personal details for the new employee.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <TextFormField control={control} name="firstName" label="First Name" required />
        <TextFormField control={control} name="middleName" label="Middle Name" />
        <TextFormField control={control} name="lastName" label="Last Name" required />
        <TextFormField control={control} name="preferredName" label="Preferred Name" />
        <TextFormField control={control} name="dateOfBirth" label="Date of Birth" type="date" />
        <SelectFormField
          control={control}
          name="gender"
          label="Gender"
          options={GENDER_OPTIONS}
          nullable
        />
        <SelectFormField
          control={control}
          name="maritalStatus"
          label="Marital Status"
          options={MARITAL_STATUS_OPTIONS}
          nullable
        />
        <TextFormField control={control} name="nationality" label="Nationality" />
      </div>

      <Separator />

      <div>
        <h3 className="text-base font-semibold">Contact Information</h3>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <TextFormField control={control} name="workEmail" label="Work Email" type="email" required />
        <TextFormField control={control} name="personalEmail" label="Personal Email" type="email" />
        <TextFormField control={control} name="workPhone" label="Work Phone" />
        <TextFormField control={control} name="personalPhone" label="Personal Phone" />
        <TextFormField control={control} name="mobilePhone" label="Mobile Phone" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 2: Job Info
// ---------------------------------------------------------------------------

function JobStep({
  control,
  referenceData,
}: {
  control: Control<CreateEmployeeInput>;
  referenceData: ReferenceData;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Job Information</h3>
        <p className="text-sm text-muted-foreground">
          Employment details and organizational assignment.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <TextFormField control={control} name="employeeNumber" label="Employee Number" placeholder="Auto-generated if left blank" />
        <TextFormField control={control} name="hireDate" label="Hire Date" type="date" required />
        <TextFormField control={control} name="originalHireDate" label="Original Hire Date" type="date" />
        <SelectFormField
          control={control}
          name="employmentStatus"
          label="Status"
          options={EMPLOYMENT_STATUS_OPTIONS}
        />
        <SelectFormField
          control={control}
          name="employmentType"
          label="Employment Type"
          options={EMPLOYMENT_TYPE_OPTIONS}
        />
      </div>

      <Separator />

      <div>
        <h3 className="text-base font-semibold">Job Assignment</h3>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ReferenceSelectField
          control={control}
          name="jobTitleId"
          label="Job Title"
          options={referenceData.jobTitles}
        />
        <ReferenceSelectField
          control={control}
          name="departmentId"
          label="Department"
          options={referenceData.departments}
        />
        <ReferenceSelectField
          control={control}
          name="divisionId"
          label="Division"
          options={referenceData.divisions}
        />
        <ReferenceSelectField
          control={control}
          name="locationId"
          label="Location"
          options={referenceData.locations}
        />
        <ReferenceSelectField
          control={control}
          name="reportsTo"
          label="Reports To"
          options={referenceData.employees}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 3: Compensation
// ---------------------------------------------------------------------------

function CompensationStep({
  control,
}: {
  control: Control<CreateEmployeeInput>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Compensation</h3>
        <p className="text-sm text-muted-foreground">
          Salary and payment details. All fields are optional.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <TextFormField
          control={control}
          name="salaryAmount"
          label="Salary Amount"
          inputMode="decimal"
          placeholder="0.00"
        />
        <TextFormField
          control={control}
          name="salaryCurrency"
          label="Currency"
          maxLength={3}
          placeholder="BBD"
        />
        <SelectFormField
          control={control}
          name="payFrequency"
          label="Pay Frequency"
          options={PAY_FREQUENCY_OPTIONS}
          nullable
        />
        <SelectFormField
          control={control}
          name="payType"
          label="Pay Type"
          options={PAY_TYPE_OPTIONS}
          nullable
        />
      </div>

      <Separator />

      <div>
        <h3 className="text-base font-semibold">Barbados / Identification</h3>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <TextFormField control={control} name="nationalId" label="National ID" />
        <TextFormField control={control} name="nisNumber" label="NIS Number" />
        <TextFormField control={control} name="taxId" label="Tax ID" />
        <TextFormField control={control} name="workPermitNumber" label="Work Permit Number" />
        <TextFormField control={control} name="workPermitExpiry" label="Work Permit Expiry" type="date" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 4: Emergency Contact
// ---------------------------------------------------------------------------

function EmergencyStep({
  control,
}: {
  control: Control<CreateEmployeeInput>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Emergency Contact</h3>
        <p className="text-sm text-muted-foreground">
          Primary emergency contact information. All fields are optional.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <TextFormField control={control} name="emergencyContactName" label="Contact Name" />
        <TextFormField control={control} name="emergencyContactRelationship" label="Relationship" />
        <TextFormField control={control} name="emergencyContactPhone" label="Phone" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 5: Custom Fields
// ---------------------------------------------------------------------------

function CustomFieldsStep({
  fields,
  values,
  onChange,
  loaded,
}: {
  fields: CustomFieldWithValue[];
  values: Record<string, string | number | boolean | null>;
  onChange: (definitionId: string, value: string | number | boolean | null) => void;
  loaded: boolean;
}) {
  if (!loaded) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (fields.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold">Custom Fields</h3>
          <p className="text-sm text-muted-foreground">
            No custom fields have been defined. You can create them in Settings
            &rarr; Custom Fields.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Custom Fields</h3>
        <p className="text-sm text-muted-foreground">
          Fill in any additional custom fields defined by your organization.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {fields.map((field) => (
          <CustomFieldRenderer
            key={field.definitionId}
            field={field}
            value={values[field.definitionId] ?? null}
            onChange={(val) => onChange(field.definitionId, val)}
          />
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 6: Review & Submit
// ---------------------------------------------------------------------------

function ReviewStep({
  values,
  referenceData,
}: {
  values: CreateEmployeeInput;
  referenceData: ReferenceData;
}) {
  function refName(
    list: { id: string; name: string }[],
    id: string | null | undefined,
  ): string {
    if (!id) return "—";
    return list.find((item) => item.id === id)?.name ?? "—";
  }

  function enumLabel(
    options: { value: string; label: string }[],
    value: string | null | undefined,
  ): string {
    if (!value) return "—";
    return options.find((o) => o.value === value)?.label ?? value;
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Review & Submit</h3>
        <p className="text-sm text-muted-foreground">
          Please verify the information below before creating the employee.
        </p>
      </div>

      <ReviewSection title="Personal Information">
        <ReviewRow label="Name" value={`${values.firstName}${values.middleName ? ` ${values.middleName}` : ""} ${values.lastName}`} />
        {values.preferredName && <ReviewRow label="Preferred Name" value={values.preferredName} />}
        <ReviewRow label="Date of Birth" value={values.dateOfBirth ?? "—"} />
        <ReviewRow label="Gender" value={enumLabel(GENDER_OPTIONS, values.gender)} />
        <ReviewRow label="Marital Status" value={enumLabel(MARITAL_STATUS_OPTIONS, values.maritalStatus)} />
        {values.nationality && <ReviewRow label="Nationality" value={values.nationality} />}
      </ReviewSection>

      <ReviewSection title="Contact">
        <ReviewRow label="Work Email" value={values.workEmail} />
        {values.personalEmail && <ReviewRow label="Personal Email" value={values.personalEmail} />}
        {values.workPhone && <ReviewRow label="Work Phone" value={values.workPhone} />}
        {values.personalPhone && <ReviewRow label="Personal Phone" value={values.personalPhone} />}
        {values.mobilePhone && <ReviewRow label="Mobile Phone" value={values.mobilePhone} />}
      </ReviewSection>

      <ReviewSection title="Employment">
        <ReviewRow label="Employee Number" value={values.employeeNumber || "(Auto-generated)"} />
        <ReviewRow label="Hire Date" value={values.hireDate} />
        {values.originalHireDate && <ReviewRow label="Original Hire Date" value={values.originalHireDate} />}
        <ReviewRow label="Status" value={enumLabel(EMPLOYMENT_STATUS_OPTIONS, values.employmentStatus)} />
        <ReviewRow label="Type" value={enumLabel(EMPLOYMENT_TYPE_OPTIONS, values.employmentType)} />
        <ReviewRow label="Job Title" value={refName(referenceData.jobTitles, values.jobTitleId)} />
        <ReviewRow label="Department" value={refName(referenceData.departments, values.departmentId)} />
        <ReviewRow label="Division" value={refName(referenceData.divisions, values.divisionId)} />
        <ReviewRow label="Location" value={refName(referenceData.locations, values.locationId)} />
        <ReviewRow label="Reports To" value={refName(referenceData.employees, values.reportsTo)} />
      </ReviewSection>

      {(values.salaryAmount || values.payFrequency || values.payType) && (
        <ReviewSection title="Compensation">
          {values.salaryAmount && (
            <ReviewRow
              label="Salary"
              value={`${values.salaryCurrency ?? "BBD"} ${values.salaryAmount}`}
            />
          )}
          <ReviewRow label="Pay Frequency" value={enumLabel(PAY_FREQUENCY_OPTIONS, values.payFrequency)} />
          <ReviewRow label="Pay Type" value={enumLabel(PAY_TYPE_OPTIONS, values.payType)} />
        </ReviewSection>
      )}

      {(values.nationalId || values.nisNumber || values.taxId || values.workPermitNumber) && (
        <ReviewSection title="Barbados / Identification">
          {values.nationalId && <ReviewRow label="National ID" value={values.nationalId} />}
          {values.nisNumber && <ReviewRow label="NIS Number" value={values.nisNumber} />}
          {values.taxId && <ReviewRow label="Tax ID" value={values.taxId} />}
          {values.workPermitNumber && <ReviewRow label="Work Permit" value={values.workPermitNumber} />}
          {values.workPermitExpiry && <ReviewRow label="Work Permit Expiry" value={values.workPermitExpiry} />}
        </ReviewSection>
      )}

      {(values.emergencyContactName || values.emergencyContactPhone) && (
        <ReviewSection title="Emergency Contact">
          {values.emergencyContactName && <ReviewRow label="Name" value={values.emergencyContactName} />}
          {values.emergencyContactRelationship && <ReviewRow label="Relationship" value={values.emergencyContactRelationship} />}
          {values.emergencyContactPhone && <ReviewRow label="Phone" value={values.emergencyContactPhone} />}
        </ReviewSection>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Review helpers
// ---------------------------------------------------------------------------

function ReviewSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h4 className="text-sm font-semibold text-muted-foreground mb-2">
        {title}
      </h4>
      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">{children}</div>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
