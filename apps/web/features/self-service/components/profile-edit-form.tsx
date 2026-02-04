"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Save, X, SendHorizonal, Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import type { EmployeeDetailData } from "@/features/employees/types";
import { updateOwnProfile } from "../actions/update-own-profile";
import { submitChangeRequest } from "../actions/change-requests";
import {
  updateOwnProfileSchema,
  SELF_EDITABLE_FIELDS,
  REQUEST_REQUIRED_FIELDS,
  type RequestRequiredField,
} from "../schemas/profile-changes";
import type { ChangeRequestItem } from "./my-profile";

interface ProfileEditFormProps {
  employee: EmployeeDetailData;
  pendingRequests: ChangeRequestItem[];
  onCancel: () => void;
  onSaved: () => void;
}

const MARITAL_STATUS_OPTIONS = [
  { value: "single", label: "Single" },
  { value: "married", label: "Married" },
  { value: "divorced", label: "Divorced" },
  { value: "widowed", label: "Widowed" },
  { value: "separated", label: "Separated" },
  { value: "domestic_partnership", label: "Domestic Partnership" },
];

const FIELD_LABELS: Record<string, string> = {
  firstName: "First Name",
  middleName: "Middle Name",
  lastName: "Last Name",
  preferredName: "Preferred Name",
  maritalStatus: "Marital Status",
  personalPhone: "Personal Phone",
  mobilePhone: "Mobile Phone",
  personalEmail: "Personal Email",
  emergencyContactName: "Emergency Contact Name",
  emergencyContactRelationship: "Emergency Contact Relationship",
  emergencyContactPhone: "Emergency Contact Phone",
};

type SelfEditableValues = z.infer<typeof updateOwnProfileSchema>;

export function ProfileEditForm({
  employee,
  pendingRequests,
  onCancel,
  onSaved,
}: ProfileEditFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [changeRequestDialog, setChangeRequestDialog] = useState<{
    fieldName: RequestRequiredField;
    currentValue: string | null;
  } | null>(null);
  const [requestReason, setRequestReason] = useState("");
  const [requestValue, setRequestValue] = useState("");

  const pendingFieldSet = new Set(
    pendingRequests
      .filter((r) => r.status === "pending")
      .map((r) => r.fieldName),
  );

  const form = useForm<SelfEditableValues>({
    resolver: zodResolver(updateOwnProfileSchema),
    defaultValues: {
      personalPhone: employee.personalPhone ?? "",
      mobilePhone: employee.mobilePhone ?? "",
      personalEmail: employee.personalEmail ?? "",
      emergencyContactName: employee.emergencyContactName ?? "",
      emergencyContactRelationship:
        employee.emergencyContactRelationship ?? "",
      emergencyContactPhone: employee.emergencyContactPhone ?? "",
    },
  });

  function handleSaveSelfEditable(data: SelfEditableValues) {
    startTransition(async () => {
      const result = await updateOwnProfile(data);
      if (result.success) {
        toast({
          title: "Profile updated",
          description: "Your contact information has been saved.",
        });
        router.refresh();
        onSaved();
      } else {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive",
        });
      }
    });
  }

  function openChangeRequestDialog(
    fieldName: RequestRequiredField,
    currentValue: string | null,
  ) {
    setChangeRequestDialog({ fieldName, currentValue });
    setRequestValue("");
    setRequestReason("");
  }

  function handleSubmitChangeRequest() {
    if (!changeRequestDialog) return;

    startTransition(async () => {
      const result = await submitChangeRequest({
        fieldName: changeRequestDialog.fieldName,
        requestedValue: requestValue,
        reason: requestReason || undefined,
      });
      if (result.success) {
        toast({
          title: "Change request submitted",
          description:
            "HR will review your request and notify you of the outcome.",
        });
        setChangeRequestDialog(null);
        router.refresh();
      } else {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive",
        });
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Edit Profile</h2>
        <Button variant="ghost" onClick={onCancel}>
          <X className="mr-2 h-4 w-4" />
          Cancel
        </Button>
      </div>

      {/* Self-editable fields */}
      <form onSubmit={form.handleSubmit(handleSaveSelfEditable)}>
        <div className="rounded-lg border p-6 space-y-6">
          <h3 className="text-lg font-semibold">Contact Information</h3>
          <p className="text-sm text-muted-foreground">
            You can update these fields directly.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="personalEmail">Personal Email</Label>
              <Input
                id="personalEmail"
                type="email"
                {...form.register("personalEmail")}
              />
              {form.formState.errors.personalEmail && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.personalEmail.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="personalPhone">Personal Phone</Label>
              <Input
                id="personalPhone"
                {...form.register("personalPhone")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="mobilePhone">Mobile Phone</Label>
              <Input id="mobilePhone" {...form.register("mobilePhone")} />
            </div>
          </div>

          <Separator />

          <h3 className="text-lg font-semibold">Emergency Contact</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="emergencyContactName">Contact Name</Label>
              <Input
                id="emergencyContactName"
                {...form.register("emergencyContactName")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="emergencyContactRelationship">
                Relationship
              </Label>
              <Input
                id="emergencyContactRelationship"
                {...form.register("emergencyContactRelationship")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="emergencyContactPhone">Phone</Label>
              <Input
                id="emergencyContactPhone"
                {...form.register("emergencyContactPhone")}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Changes
            </Button>
          </div>
        </div>
      </form>

      {/* Request-required fields */}
      <div className="rounded-lg border p-6 space-y-6">
        <h3 className="text-lg font-semibold">Personal Details</h3>
        <p className="text-sm text-muted-foreground">
          Changes to these fields require HR approval. Click &quot;Request
          Change&quot; to submit a request.
        </p>

        <div className="space-y-3">
          {(
            [
              {
                field: "firstName" as const,
                label: "First Name",
                value: employee.firstName,
              },
              {
                field: "middleName" as const,
                label: "Middle Name",
                value: employee.middleName,
              },
              {
                field: "lastName" as const,
                label: "Last Name",
                value: employee.lastName,
              },
              {
                field: "preferredName" as const,
                label: "Preferred Name",
                value: employee.preferredName,
              },
              {
                field: "maritalStatus" as const,
                label: "Marital Status",
                value: employee.maritalStatus,
              },
            ] as const
          ).map(({ field, label, value }) => (
            <div
              key={field}
              className="flex items-center justify-between py-2 border-b last:border-b-0"
            >
              <div>
                <span className="text-sm font-medium text-muted-foreground">
                  {label}
                </span>
                <p className="text-sm">
                  {value
                    ? field === "maritalStatus"
                      ? value
                          .replace(/_/g, " ")
                          .replace(/\b\w/g, (c) => c.toUpperCase())
                      : value
                    : "—"}
                </p>
              </div>
              {pendingFieldSet.has(field) ? (
                <Badge variant="outline" className="text-amber-600">
                  Pending Review
                </Badge>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openChangeRequestDialog(field, value)}
                >
                  <SendHorizonal className="mr-2 h-3 w-3" />
                  Request Change
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* HR-only fields info */}
      <div className="rounded-lg border p-6 space-y-4 opacity-60">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Lock className="h-4 w-4" />
          HR-Managed Fields
        </h3>
        <p className="text-sm text-muted-foreground">
          Job title, department, salary, and employment status can only be
          changed by HR. Contact your HR department for updates.
        </p>
      </div>

      {/* Change request dialog */}
      <Dialog
        open={!!changeRequestDialog}
        onOpenChange={(open) => !open && setChangeRequestDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Request Change:{" "}
              {changeRequestDialog &&
                FIELD_LABELS[changeRequestDialog.fieldName]}
            </DialogTitle>
            <DialogDescription>
              This change will be reviewed by HR before being applied.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Current Value</Label>
              <p className="text-sm text-muted-foreground">
                {changeRequestDialog?.currentValue || "—"}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="requestValue">New Value</Label>
              {changeRequestDialog?.fieldName === "maritalStatus" ? (
                <Select value={requestValue} onValueChange={setRequestValue}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {MARITAL_STATUS_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  id="requestValue"
                  value={requestValue}
                  onChange={(e) => setRequestValue(e.target.value)}
                  placeholder={`Enter new ${changeRequestDialog ? FIELD_LABELS[changeRequestDialog.fieldName]?.toLowerCase() : "value"}`}
                />
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="requestReason">Reason (optional)</Label>
              <Textarea
                id="requestReason"
                value={requestReason}
                onChange={(e) => setRequestReason(e.target.value)}
                placeholder="Why are you requesting this change?"
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setChangeRequestDialog(null)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitChangeRequest}
              disabled={isPending || !requestValue.trim()}
            >
              {isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <SendHorizonal className="mr-2 h-4 w-4" />
              )}
              Submit Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

