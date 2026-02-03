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
import { deleteDivision } from "../actions/delete-division";

interface DivisionDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  division: {
    id: string;
    name: string;
    employeeCount: number;
  } | null;
}

export function DivisionDeleteDialog({
  open,
  onOpenChange,
  division,
}: DivisionDeleteDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  if (!division) return null;

  async function handleDelete() {
    if (!division) return;
    startTransition(async () => {
      const result = await deleteDivision({ id: division.id });
      if (result.success) {
        onOpenChange(false);
        router.refresh();
      } else {
        alert(result.error ?? "Failed to delete division");
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete &ldquo;{division.name}&rdquo;?</AlertDialogTitle>
          <AlertDialogDescription>
            {division.employeeCount > 0 ? (
              <>
                This division has{" "}
                <strong>{division.employeeCount} active employee(s)</strong>.
                You must reassign them before deleting this division.
              </>
            ) : (
              "This action will soft-delete the division. It can be restored later if needed."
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
