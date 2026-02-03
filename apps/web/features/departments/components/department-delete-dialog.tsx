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
import { deleteDepartment } from "../actions/delete-department";

interface DepartmentDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  department: {
    id: string;
    name: string;
    employeeCount: number;
  } | null;
}

export function DepartmentDeleteDialog({
  open,
  onOpenChange,
  department,
}: DepartmentDeleteDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  if (!department) return null;

  async function handleDelete() {
    if (!department) return;
    startTransition(async () => {
      const result = await deleteDepartment({ id: department.id });
      if (result.success) {
        onOpenChange(false);
        router.refresh();
      } else {
        // The action throws descriptive errors for child deps / active employees
        alert(result.error ?? "Failed to delete department");
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete &ldquo;{department.name}&rdquo;?</AlertDialogTitle>
          <AlertDialogDescription>
            {department.employeeCount > 0 ? (
              <>
                This department has{" "}
                <strong>{department.employeeCount} active employee(s)</strong>.
                You must reassign them before deleting this department.
              </>
            ) : (
              "This action will soft-delete the department. It can be restored later if needed."
            )}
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
