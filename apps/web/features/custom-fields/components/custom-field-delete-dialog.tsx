"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { deleteCustomField } from "../actions/delete-custom-field";

interface CustomFieldDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  field: {
    id: string;
    fieldName: string;
  } | null;
}

export function CustomFieldDeleteDialog({
  open,
  onOpenChange,
  field,
}: CustomFieldDeleteDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  if (!field) return null;

  async function handleDelete() {
    if (!field) return;
    startTransition(async () => {
      const result = await deleteCustomField({ id: field.id });
      if (result.success) {
        onOpenChange(false);
        router.refresh();
      } else {
        alert(result.error ?? "Failed to delete custom field");
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Delete &ldquo;{field.fieldName}&rdquo;?
          </AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete the custom field definition and all
            stored values for this field across all records. This action cannot
            be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isPending ? "Deleting..." : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
