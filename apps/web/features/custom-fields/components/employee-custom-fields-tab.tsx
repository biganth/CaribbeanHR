"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getCustomFieldValues } from "../actions/get-custom-field-values";
import { saveCustomFieldValues } from "../actions/save-custom-field-values";
import {
  CustomFieldRenderer,
  CustomFieldDisplay,
} from "./custom-field-renderer";
import type { CustomFieldWithValue } from "../actions/get-custom-field-values";

interface EmployeeCustomFieldsTabProps {
  employeeId: string;
  /** Whether to show edit controls (true) or read-only display (false) */
  editable?: boolean;
}

/**
 * Self-contained custom fields tab for employee detail/edit views.
 * Fetches field definitions + values on mount, renders appropriate UI.
 */
export function EmployeeCustomFieldsTab({
  employeeId,
  editable = false,
}: EmployeeCustomFieldsTabProps) {
  const router = useRouter();
  const [fields, setFields] = useState<CustomFieldWithValue[]>([]);
  const [values, setValues] = useState<
    Record<string, string | number | boolean | null>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      const result = await getCustomFieldValues({
        entityType: "employees",
        entityId: employeeId,
      });

      if (cancelled) return;

      if (result.success && result.data) {
        setFields(result.data);
        // Initialize form values from fetched data
        const initial: Record<string, string | number | boolean | null> = {};
        for (const field of result.data) {
          initial[field.definitionId] = field.value;
        }
        setValues(initial);
      } else {
        setError(result.error ?? "Failed to load custom fields");
      }

      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [employeeId]);

  function handleValueChange(
    definitionId: string,
    value: string | number | boolean | null,
  ) {
    setValues((prev) => ({ ...prev, [definitionId]: value }));
    setSaveMessage(null);
  }

  function handleSave() {
    setSaveMessage(null);
    startTransition(async () => {
      const result = await saveCustomFieldValues({
        entityType: "employees",
        entityId: employeeId,
        values,
      });

      if (result.success) {
        setSaveMessage("Custom fields saved successfully");
        router.refresh();
      } else {
        setSaveMessage(result.error ?? "Failed to save custom fields");
      }
    });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (fields.length === 0) {
    return (
      <div className="rounded-lg border p-6">
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <h3 className="text-lg font-semibold">No Custom Fields</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            No custom fields have been defined yet. Create them in Settings
            &rarr; Custom Fields.
          </p>
        </div>
      </div>
    );
  }

  // Read-only display mode
  if (!editable) {
    return (
      <div className="rounded-lg border p-6">
        <h3 className="text-lg font-semibold mb-4">Custom Fields</h3>
        <dl className="divide-y">
          {fields.map((field) => (
            <CustomFieldDisplay key={field.definitionId} field={field} />
          ))}
        </dl>
      </div>
    );
  }

  // Editable mode
  return (
    <div className="rounded-lg border p-6 space-y-4">
      <h3 className="text-base font-semibold">Custom Fields</h3>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {fields.map((field) => (
          <CustomFieldRenderer
            key={field.definitionId}
            field={field}
            value={values[field.definitionId] ?? null}
            onChange={(val) => handleValueChange(field.definitionId, val)}
          />
        ))}
      </div>

      {saveMessage && (
        <div
          className={`rounded-md border p-3 text-sm ${
            saveMessage.includes("success")
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-destructive/50 bg-destructive/10 text-destructive"
          }`}
        >
          {saveMessage}
        </div>
      )}

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isPending}>
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Custom Fields
        </Button>
      </div>
    </div>
  );
}
