"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  createPolicySchema,
  type CreatePolicyInput,
} from "../schemas/time-off";
import { createPolicy } from "../actions/create-policy";
import { updatePolicy } from "../actions/update-policy";
import type { PolicyListRow } from "../actions/list-policies";

interface PolicyFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editData?: PolicyListRow | null;
}

const POLICY_TYPE_OPTIONS = [
  { value: "vacation", label: "Vacation" },
  { value: "sick", label: "Sick" },
  { value: "personal", label: "Personal" },
  { value: "bereavement", label: "Bereavement" },
  { value: "maternity", label: "Maternity" },
  { value: "paternity", label: "Paternity" },
  { value: "unpaid", label: "Unpaid" },
  { value: "public_holiday", label: "Public Holiday" },
  { value: "compensatory", label: "Compensatory" },
  { value: "other", label: "Other" },
];

const ACCRUAL_TYPE_OPTIONS = [
  { value: "none", label: "None" },
  { value: "annual", label: "Annual" },
  { value: "monthly", label: "Monthly" },
  { value: "bi_weekly", label: "Bi-Weekly" },
  { value: "weekly", label: "Weekly" },
  { value: "per_pay_period", label: "Per Pay Period" },
  { value: "hours_worked", label: "Hours Worked" },
];

const ACCRUAL_UNIT_OPTIONS = [
  { value: "days", label: "Days" },
  { value: "hours", label: "Hours" },
];

const ACCRUAL_START_OPTIONS = [
  { value: "hire_date", label: "Hire Date" },
  { value: "calendar_year", label: "Calendar Year" },
  { value: "fiscal_year", label: "Fiscal Year" },
  { value: "custom", label: "Custom" },
];

const NONE_VALUE = "__none__";

export function PolicyForm({ open, onOpenChange, editData }: PolicyFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const isEdit = !!editData;

  const form = useForm<CreatePolicyInput>({
    resolver: zodResolver(createPolicySchema),
    defaultValues: {
      name: editData?.name ?? "",
      code: editData?.code ?? "",
      description: editData?.description ?? "",
      policyType: editData?.policyType ?? "vacation",
      accrualType: editData?.accrualType ?? "none",
      accrualAmount: editData?.accrualAmount ?? "0",
      accrualUnit: editData?.accrualUnit ?? "days",
      accrualStartDate: editData?.accrualStartDate ?? undefined,
      maxBalance: editData?.maxBalance ?? undefined,
      maxCarryover: editData?.maxCarryover ?? undefined,
      carryoverExpiryMonths: editData?.carryoverExpiryMonths ?? undefined,
      minIncrement: editData?.minIncrement ?? "0.5",
      waitingPeriodDays: editData?.waitingPeriodDays ?? 0,
      requiresApproval: editData?.requiresApproval ?? true,
      requiresDocumentation: editData?.requiresDocumentation ?? false,
      minNoticeDays: editData?.minNoticeDays ?? undefined,
      maxConsecutiveDays: editData?.maxConsecutiveDays ?? undefined,
      isPaid: editData?.isPaid ?? true,
      payPercentage: editData?.payPercentage ?? "100.00",
      isStatutory: editData?.isStatutory ?? false,
      statutoryMinimum: editData?.statutoryMinimum ?? undefined,
      colorHex: editData?.colorHex ?? "#3B82F6",
      displayOrder: editData?.displayOrder ?? 0,
      isActive: editData?.isActive ?? true,
    },
  });

  const accrualType = form.watch("accrualType");

  async function onSubmit(values: CreatePolicyInput) {
    startTransition(async () => {
      const result = isEdit
        ? await updatePolicy({ id: editData!.id, ...values })
        : await createPolicy(values);

      if (result.success) {
        onOpenChange(false);
        form.reset();
        router.refresh();
      } else {
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            form.setError(field as keyof CreatePolicyInput, {
              message: messages[0],
            });
          }
        } else if (result.error) {
          form.setError("root", { message: result.error });
        }
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Policy" : "Create Time-Off Policy"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the policy details below."
              : "Define a new time-off policy for your organization."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {form.formState.errors.root && (
              <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
                {form.formState.errors.root.message}
              </div>
            )}

            {/* Identity Section */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground">
                Identity
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Annual Vacation" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Code *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. VAC" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="policyType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Policy Type *</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select type..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {POLICY_TYPE_OPTIONS.map((opt) => (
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
                <FormField
                  control={form.control}
                  name="colorHex"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color</FormLabel>
                      <div className="flex items-center gap-2">
                        <FormControl>
                          <Input
                            type="color"
                            className="h-10 w-14 cursor-pointer p-1"
                            {...field}
                            value={field.value ?? "#3B82F6"}
                          />
                        </FormControl>
                        <Input
                          className="flex-1"
                          value={field.value ?? "#3B82F6"}
                          onChange={field.onChange}
                          placeholder="#3B82F6"
                        />
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Optional description of this policy..."
                        rows={2}
                        {...field}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Accrual Settings Section */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground">
                Accrual Settings
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="accrualType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Accrual Type</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {ACCRUAL_TYPE_OPTIONS.map((opt) => (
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
                <FormField
                  control={form.control}
                  name="accrualUnit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Accrual Unit</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {ACCRUAL_UNIT_OPTIONS.map((opt) => (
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
              </div>

              {accrualType !== "none" && (
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="accrualAmount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Accrual Amount</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. 15" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="accrualStartDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Accrual Start Date</FormLabel>
                        <Select
                          value={field.value ?? NONE_VALUE}
                          onValueChange={(v) =>
                            field.onChange(v === NONE_VALUE ? null : v)
                          }
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value={NONE_VALUE}>None</SelectItem>
                            {ACCRUAL_START_OPTIONS.map((opt) => (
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
                </div>
              )}
            </div>

            {/* Limits Section */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground">
                Limits
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="maxBalance"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Max Balance</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="No limit"
                          {...field}
                          value={field.value ?? ""}
                          onChange={(e) =>
                            field.onChange(e.target.value || undefined)
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="maxCarryover"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Max Carryover</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="No limit"
                          {...field}
                          value={field.value ?? ""}
                          onChange={(e) =>
                            field.onChange(e.target.value || undefined)
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="minIncrement"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Min Increment</FormLabel>
                      <FormControl>
                        <Input placeholder="0.5" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Request Settings Section */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground">
                Request Settings
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="waitingPeriodDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Waiting Period (days)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          {...field}
                          onChange={(e) =>
                            field.onChange(Number(e.target.value))
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="maxConsecutiveDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Max Consecutive Days</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          placeholder="No limit"
                          value={field.value ?? ""}
                          onChange={(e) =>
                            field.onChange(
                              e.target.value
                                ? Number(e.target.value)
                                : undefined,
                            )
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="requiresApproval"
                  render={({ field }) => (
                    <FormItem className="flex flex-col justify-end">
                      <FormLabel>Requires Approval</FormLabel>
                      <div className="flex items-center gap-2 h-10">
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <span className="text-sm text-muted-foreground">
                          {field.value ? "Yes" : "No"}
                        </span>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="requiresDocumentation"
                  render={({ field }) => (
                    <FormItem className="flex flex-col justify-end">
                      <FormLabel>Requires Documentation</FormLabel>
                      <div className="flex items-center gap-2 h-10">
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <span className="text-sm text-muted-foreground">
                          {field.value ? "Yes" : "No"}
                        </span>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Pay Settings Section */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground">
                Pay Settings
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="isPaid"
                  render={({ field }) => (
                    <FormItem className="flex flex-col justify-end">
                      <FormLabel>Paid Leave</FormLabel>
                      <div className="flex items-center gap-2 h-10">
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <span className="text-sm text-muted-foreground">
                          {field.value ? "Paid" : "Unpaid"}
                        </span>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="payPercentage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Pay Percentage</FormLabel>
                      <FormControl>
                        <Input placeholder="100.00" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Barbados Statutory Section */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground">
                Barbados Statutory
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="isStatutory"
                  render={({ field }) => (
                    <FormItem className="flex flex-col justify-end">
                      <FormLabel>Statutory Requirement</FormLabel>
                      <div className="flex items-center gap-2 h-10">
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <span className="text-sm text-muted-foreground">
                          {field.value ? "Yes" : "No"}
                        </span>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="statutoryMinimum"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Statutory Minimum</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. 15"
                          {...field}
                          value={field.value ?? ""}
                          onChange={(e) =>
                            field.onChange(e.target.value || undefined)
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Display Settings */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground">
                Display
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="displayOrder"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Display Order</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          {...field}
                          onChange={(e) =>
                            field.onChange(Number(e.target.value))
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-col justify-end">
                      <FormLabel>Active</FormLabel>
                      <div className="flex items-center gap-2 h-10">
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <span className="text-sm text-muted-foreground">
                          {field.value ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending
                  ? isEdit
                    ? "Saving..."
                    : "Creating..."
                  : isEdit
                    ? "Save Changes"
                    : "Create Policy"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
