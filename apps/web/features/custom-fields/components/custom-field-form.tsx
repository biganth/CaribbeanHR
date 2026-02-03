"use client";

import { useTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, X } from "lucide-react";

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
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  FIELD_TYPES,
  FIELD_TYPE_LABELS,
  ENTITY_TYPES,
  ENTITY_TYPE_LABELS,
  type FieldType,
} from "../schemas/custom-field";
import { createCustomFieldSchema } from "../schemas/custom-field";
import { createCustomField } from "../actions/create-custom-field";
import { updateCustomField } from "../actions/update-custom-field";
import type { CustomFieldListRow } from "../actions/list-custom-fields";

interface CustomFieldFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editData?: CustomFieldListRow | null;
}

/** Form values shape (options stored as array of { value: string } for useFieldArray) */
interface FormValues {
  fieldName: string;
  fieldKey: string;
  fieldType: FieldType;
  options: { value: string }[];
  isRequired: boolean;
  appliesTo: "employees" | "departments" | "locations";
  displayOrder: number;
  isActive: boolean;
}

function toFieldKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .replace(/^(\d)/, "_$1");
}

export function CustomFieldForm({
  open,
  onOpenChange,
  editData,
}: CustomFieldFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const isEdit = !!editData;

  const form = useForm<FormValues>({
    // We validate manually on submit since the Zod schema uses .refine()
    defaultValues: {
      fieldName: editData?.fieldName ?? "",
      fieldKey: editData?.fieldKey ?? "",
      fieldType: (editData?.fieldType as FieldType) ?? "text",
      options:
        editData?.options?.map((o) => ({ value: o })) ?? [],
      isRequired: editData?.isRequired ?? false,
      appliesTo:
        (editData?.appliesTo as FormValues["appliesTo"]) ?? "employees",
      displayOrder: editData?.displayOrder ?? 0,
      isActive: editData?.isActive ?? true,
    },
  });

  const { fields: optionFields, append, remove } = useFieldArray({
    control: form.control,
    name: "options",
  });

  const watchFieldType = form.watch("fieldType");
  const showOptions = watchFieldType === "select";

  // Auto-generate key from name (only for new fields)
  const handleNameChange = (name: string) => {
    if (!isEdit) {
      form.setValue("fieldKey", toFieldKey(name));
    }
  };

  async function onSubmit(values: FormValues) {
    startTransition(async () => {
      const options = showOptions
        ? values.options.map((o) => o.value).filter(Boolean)
        : null;

      // Validate with Zod
      const payload = {
        fieldName: values.fieldName,
        fieldKey: values.fieldKey,
        fieldType: values.fieldType,
        options,
        isRequired: values.isRequired,
        appliesTo: values.appliesTo,
        displayOrder: values.displayOrder,
        isActive: values.isActive,
      };

      const parsed = createCustomFieldSchema.safeParse(payload);
      if (!parsed.success) {
        const errors = parsed.error.flatten();
        for (const [field, messages] of Object.entries(
          errors.fieldErrors,
        )) {
          if (messages && messages.length > 0) {
            form.setError(field as keyof FormValues, {
              message: messages[0],
            });
          }
        }
        if (errors.formErrors.length > 0) {
          form.setError("root", { message: errors.formErrors[0] });
        }
        return;
      }

      const result = isEdit
        ? await updateCustomField({
            id: editData!.id,
            ...payload,
          })
        : await createCustomField(payload);

      if (result.success) {
        onOpenChange(false);
        form.reset();
        router.refresh();
      } else {
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            form.setError(field as keyof FormValues, {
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
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Custom Field" : "Create Custom Field"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the custom field definition."
              : "Define a new custom field for your organization."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {form.formState.errors.root && (
              <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
                {form.formState.errors.root.message}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="fieldName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. T-Shirt Size"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          handleNameChange(e.target.value);
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="fieldKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Key *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. t_shirt_size"
                        {...field}
                        disabled={isEdit}
                      />
                    </FormControl>
                    <FormDescription>
                      Unique identifier (auto-generated)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="fieldType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type *</FormLabel>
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
                        {FIELD_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {FIELD_TYPE_LABELS[type]}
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
                name="appliesTo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Applies To *</FormLabel>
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
                        {ENTITY_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {ENTITY_TYPE_LABELS[type]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {showOptions && (
              <div className="space-y-2">
                <FormLabel>Options *</FormLabel>
                {optionFields.map((item, index) => (
                  <div key={item.id} className="flex items-center gap-2">
                    <Input
                      {...form.register(`options.${index}.value`)}
                      placeholder={`Option ${index + 1}`}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0"
                      onClick={() => remove(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append({ value: "" })}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Option
                </Button>
                {form.formState.errors.options && (
                  <p className="text-sm text-destructive">
                    {typeof form.formState.errors.options === "object" &&
                    "message" in form.formState.errors.options
                      ? (form.formState.errors.options.message as string)
                      : "Options are required for dropdown fields"}
                  </p>
                )}
              </div>
            )}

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
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="isRequired"
                  render={({ field }) => (
                    <FormItem className="flex flex-col justify-end">
                      <FormLabel>Required</FormLabel>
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
                    : "Create Field"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
