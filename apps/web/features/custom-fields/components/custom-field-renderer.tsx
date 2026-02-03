"use client";

import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import type { CustomFieldWithValue } from "../actions/get-custom-field-values";

const NONE_VALUE = "__none__";

interface CustomFieldRendererProps {
  field: CustomFieldWithValue;
  value: string | number | boolean | null;
  onChange: (value: string | number | boolean | null) => void;
  disabled?: boolean;
}

/**
 * Renders a form input for a custom field definition based on its type.
 * Maps field type to the appropriate UI component.
 */
export function CustomFieldRenderer({
  field,
  value,
  onChange,
  disabled,
}: CustomFieldRendererProps) {
  const id = `custom-field-${field.definitionId}`;

  switch (field.fieldType) {
    case "text":
      return (
        <div className="space-y-2">
          <Label htmlFor={id}>
            {field.fieldName}
            {field.isRequired && " *"}
          </Label>
          <Input
            id={id}
            type="text"
            value={(value as string) ?? ""}
            onChange={(e) => onChange(e.target.value || null)}
            disabled={disabled}
            placeholder={`Enter ${field.fieldName.toLowerCase()}...`}
          />
        </div>
      );

    case "number":
      return (
        <div className="space-y-2">
          <Label htmlFor={id}>
            {field.fieldName}
            {field.isRequired && " *"}
          </Label>
          <Input
            id={id}
            type="number"
            step="any"
            value={value !== null && value !== undefined ? String(value) : ""}
            onChange={(e) => {
              const val = e.target.value;
              onChange(val ? Number(val) : null);
            }}
            disabled={disabled}
            placeholder={`Enter ${field.fieldName.toLowerCase()}...`}
          />
        </div>
      );

    case "date":
      return (
        <div className="space-y-2">
          <Label htmlFor={id}>
            {field.fieldName}
            {field.isRequired && " *"}
          </Label>
          <Input
            id={id}
            type="date"
            value={(value as string) ?? ""}
            onChange={(e) => onChange(e.target.value || null)}
            disabled={disabled}
          />
        </div>
      );

    case "boolean":
      return (
        <div className="space-y-2">
          <Label htmlFor={id}>
            {field.fieldName}
            {field.isRequired && " *"}
          </Label>
          <div className="flex items-center gap-2 h-10">
            <Switch
              id={id}
              checked={!!value}
              onCheckedChange={(checked) => onChange(checked)}
              disabled={disabled}
            />
            <span className="text-sm text-muted-foreground">
              {value ? "Yes" : "No"}
            </span>
          </div>
        </div>
      );

    case "select":
      return (
        <div className="space-y-2">
          <Label htmlFor={id}>
            {field.fieldName}
            {field.isRequired && " *"}
          </Label>
          <Select
            value={(value as string) ?? NONE_VALUE}
            onValueChange={(v) => onChange(v === NONE_VALUE ? null : v)}
            disabled={disabled}
          >
            <SelectTrigger id={id}>
              <SelectValue placeholder={`Select ${field.fieldName.toLowerCase()}...`} />
            </SelectTrigger>
            <SelectContent>
              {!field.isRequired && (
                <SelectItem value={NONE_VALUE}>None</SelectItem>
              )}
              {field.options?.map((opt) => (
                <SelectItem key={opt} value={opt}>
                  {opt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      );

    case "url":
      return (
        <div className="space-y-2">
          <Label htmlFor={id}>
            {field.fieldName}
            {field.isRequired && " *"}
          </Label>
          <Input
            id={id}
            type="url"
            value={(value as string) ?? ""}
            onChange={(e) => onChange(e.target.value || null)}
            disabled={disabled}
            placeholder="https://..."
          />
        </div>
      );

    case "email":
      return (
        <div className="space-y-2">
          <Label htmlFor={id}>
            {field.fieldName}
            {field.isRequired && " *"}
          </Label>
          <Input
            id={id}
            type="email"
            value={(value as string) ?? ""}
            onChange={(e) => onChange(e.target.value || null)}
            disabled={disabled}
            placeholder="email@example.com"
          />
        </div>
      );

    case "phone":
      return (
        <div className="space-y-2">
          <Label htmlFor={id}>
            {field.fieldName}
            {field.isRequired && " *"}
          </Label>
          <Input
            id={id}
            type="tel"
            value={(value as string) ?? ""}
            onChange={(e) => onChange(e.target.value || null)}
            disabled={disabled}
            placeholder="+1 (246) 555-0100"
          />
        </div>
      );

    default:
      return null;
  }
}

/**
 * Display-only renderer for showing a custom field value (used in detail view).
 */
export function CustomFieldDisplay({
  field,
}: {
  field: CustomFieldWithValue;
}) {
  let displayValue: string;

  if (field.value === null || field.value === undefined) {
    displayValue = "\u2014";
  } else if (field.fieldType === "boolean") {
    displayValue = field.value ? "Yes" : "No";
  } else if (field.fieldType === "date" && typeof field.value === "string") {
    try {
      displayValue = new Date(field.value).toLocaleDateString("en-BB", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      displayValue = field.value;
    }
  } else if (field.fieldType === "url" && typeof field.value === "string") {
    return (
      <div className="grid grid-cols-3 gap-4 py-2">
        <dt className="text-sm font-medium text-muted-foreground">
          {field.fieldName}
        </dt>
        <dd className="col-span-2 text-sm">
          <a
            href={field.value}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline"
          >
            {field.value}
          </a>
        </dd>
      </div>
    );
  } else {
    displayValue = String(field.value);
  }

  return (
    <div className="grid grid-cols-3 gap-4 py-2">
      <dt className="text-sm font-medium text-muted-foreground">
        {field.fieldName}
      </dt>
      <dd className="col-span-2 text-sm">{displayValue}</dd>
    </div>
  );
}
